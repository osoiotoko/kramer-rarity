import { beforeEach, describe, expect, it } from 'vitest'
import { openDb, type DB } from './db.js'
import { saveResult, startIndexing, getCollection } from './repo.js'
import { Indexer } from './indexer.js'
import { RateLimiter } from './ratelimit.js'
import { setContextForTests, type AppContext } from './context.js'
import type { RawNft, TraitProvider } from '../providers/types.js'
import { POST as postCollections } from '../../app/api/collections/route.js'
import { GET as getStatus } from '../../app/api/collections/[address]/route.js'
import { GET as getNftsPage } from '../../app/api/collections/[address]/nfts/route.js'
import { POST as postRefresh } from '../../app/api/collections/[address]/refresh/route.js'

const ADDR = 'J1S9H3QjnRtBbbuD4HjPV6RpRhwuk4zKbxsnCHuTgh9w'
const OTHER = 'So11111111111111111111111111111111111111112'

class FakeProvider implements TraitProvider {
  async *fetchCollection(): AsyncGenerator<RawNft[], void, void> {
    yield [{ mint: 'm1', name: 'X #1', image: '', traits: { A: '1' } }]
  }
}

function makeCtx(overrides: Partial<AppContext> = {}): AppContext & { db: DB } {
  const db = openDb(':memory:')
  const ctx: AppContext = {
    db,
    indexer: new Indexer({ db, provider: new FakeProvider(), now: () => '2026-07-05T12:00:00Z' }),
    resolver: { resolveNftCollection: async () => null },
    startLimiter: new RateLimiter(100, 3600_000),
    globalLimiter: new RateLimiter(1000, 24 * 3600_000),
    ...overrides,
  }
  setContextForTests(ctx)
  return ctx as AppContext & { db: DB }
}

function post(url: string, body: unknown): Request {
  return new Request(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const params = (address: string) => ({ params: Promise.resolve({ address }) })

describe('POST /api/collections', () => {
  beforeEach(() => {
    makeCtx()
  })

  it('невалидный адрес — 400', async () => {
    const res = await postCollections(post('http://t/api/collections', { address: 'мусор' }))
    expect(res.status).toBe(400)
  })

  it('новый адрес — started и запуск индексации', async () => {
    const ctx = makeCtx()
    const res = await postCollections(post('http://t/api/collections', { address: ADDR }))
    expect(await res.json()).toEqual({ kind: 'started' })
    await ctx.indexer.idle()
    expect(getCollection(ctx.db, ADDR)!.status).toBe('ready')
  })

  it('существующая — exists со статусом', async () => {
    const ctx = makeCtx()
    startIndexing(ctx.db, ADDR)
    const res = await postCollections(post('http://t/api/collections', { address: ADDR }))
    expect(await res.json()).toEqual({ kind: 'exists', status: 'fetching' })
  })

  it('адрес отдельной NFT — подсказка с коллекцией, индексация не стартует', async () => {
    const ctx = makeCtx({
      resolver: { resolveNftCollection: async () => OTHER },
    })
    const res = await postCollections(post('http://t/api/collections', { address: ADDR }))
    expect(await res.json()).toEqual({ kind: 'nft', collection: OTHER })
    expect(getCollection(ctx.db, ADDR)).toBeNull()
  })

  it('лимит запусков с IP — 429', async () => {
    makeCtx({ startLimiter: new RateLimiter(0, 3600_000) })
    const res = await postCollections(post('http://t/api/collections', { address: ADDR }))
    expect(res.status).toBe(429)
  })

  it('глобальный суточный лимит — 429', async () => {
    makeCtx({ globalLimiter: new RateLimiter(0, 24 * 3600_000) })
    const res = await postCollections(post('http://t/api/collections', { address: ADDR }))
    expect(res.status).toBe(429)
    expect(((await res.json()) as { error: string }).error).toContain('Суточный лимит')
  })
})

describe('GET /api/collections/[address] и /nfts', () => {
  it('404 для неизвестной; статус и страница для готовой', async () => {
    const ctx = makeCtx()
    expect((await getStatus(new Request('http://t'), params(ADDR))).status).toBe(404)
    startIndexing(ctx.db, ADDR)
    saveResult(ctx.db, ADDR, 'Тест',
      [{ mint: 'm1', name: 'Тест #1', image: '', traits: { A: '1' }, score: 1, rank: 1 }],
      [{ traitType: 'A', value: '1', count: 1, score: 1 }], '2026-07-05T12:00:00Z')
    const status = await (await getStatus(new Request('http://t'), params(ADDR))).json()
    expect(status).toMatchObject({ status: 'ready', name: 'Тест', itemCount: 1 })
    const page = await (
      await getNftsPage(new Request(`http://t/api/x/nfts?page=1&q=`), params(ADDR))
    ).json()
    expect(page).toMatchObject({ total: 1, pageSize: 50 })
    expect(page.rows[0].mint).toBe('m1')
  })

  it('дробный page не приводит к 500 — округляется вниз до целой страницы', async () => {
    const ctx = makeCtx()
    startIndexing(ctx.db, ADDR)
    saveResult(ctx.db, ADDR, 'Тест',
      [{ mint: 'm1', name: 'Тест #1', image: '', traits: { A: '1' }, score: 1, rank: 1 }],
      [{ traitType: 'A', value: '1', count: 1, score: 1 }], '2026-07-05T12:00:00Z')
    const res = await getNftsPage(new Request(`http://t/api/x/nfts?page=1.5&q=`), params(ADDR))
    expect(res.status).toBe(200)
    const page = await res.json()
    expect(page.rows[0].mint).toBe('m1')
  })
})

describe('POST /api/collections/[address]/refresh', () => {
  it('404 для не-ready; запуск и кулдаун для ready', async () => {
    const ctx = makeCtx()
    expect((await postRefresh(new Request('http://t', { method: 'POST' }), params(ADDR))).status).toBe(404)
    startIndexing(ctx.db, ADDR)
    saveResult(ctx.db, ADDR, null,
      [{ mint: 'm1', name: 'X #1', image: '', traits: { A: '1' }, score: 1, rank: 1 }],
      [{ traitType: 'A', value: '1', count: 1, score: 1 }], '2026-07-01T00:00:00Z')
    const first = await postRefresh(new Request('http://t', { method: 'POST' }), params(ADDR))
    expect(await first.json()).toEqual({ kind: 'refreshing' })
    await ctx.indexer.idle()
    const second = await postRefresh(new Request('http://t', { method: 'POST' }), params(ADDR))
    expect(second.status).toBe(429)
  })
})
