import { describe, expect, it } from 'vitest'
import { openDb, type DB } from './db.js'
import { getCollection, getNft, pageNfts, traitStats } from './repo.js'
import { Indexer } from './indexer.js'
import {
  ProviderUnavailableError,
  type RawNft,
  type TraitProvider,
} from '../providers/types.js'

const ADDR = 'J1S9H3QjnRtBbbuD4HjPV6RpRhwuk4zKbxsnCHuTgh9w'

function raw(mint: string, name: string, traits: Record<string, string>): RawNft {
  return { mint, name, image: `https://img/${mint}.png`, traits }
}

class FakeProvider implements TraitProvider {
  calls = 0
  constructor(
    private pages: RawNft[][],
    private fail?: Error
  ) {}
  async *fetchCollection(
    _address: string,
    onProgress?: (loaded: number) => void
  ): AsyncGenerator<RawNft[], void, void> {
    this.calls++
    if (this.fail) throw this.fail
    let loaded = 0
    for (const page of this.pages) {
      loaded += page.length
      onProgress?.(loaded)
      yield page
    }
  }
}

function makeIndexer(db: DB, provider: TraitProvider) {
  return new Indexer({ db, provider, now: () => '2026-07-05T12:00:00.000Z' })
}

describe('Indexer', () => {
  it('успешный конвейер: ready, ранги, имя без #N, статистика трейтов', async () => {
    const db = openDb(':memory:')
    const provider = new FakeProvider([
      [raw('m1', 'Тест #1', { Hat: 'Crown' }), raw('m2', 'Тест #2', { Hat: 'Cap' })],
      [raw('m3', 'Тест #3', { Hat: 'Cap' }), raw('m4', 'Тест #4', { Hat: 'Cap' })],
    ])
    const indexer = makeIndexer(db, provider)
    indexer.request(ADDR)
    await indexer.idle()
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'ready',
      name: 'Тест',
      itemCount: 4,
      fetchedAt: '2026-07-05T12:00:00.000Z',
    })
    const { rows } = pageNfts(db, ADDR, { page: 1, pageSize: 50, q: '' })
    expect(rows[0]).toMatchObject({ mint: 'm1', rank: 1 })
    // очки редкости: Crown = ln(2) − m, где m = (ln 2 + 3·ln(2/3))/4 ≈ −0.1308
    expect(rows[0].score).toBeCloseTo(0.823959, 5)
    const capStat = traitStats(db, ADDR).find((s) => s.value === 'Cap')!
    expect(capStat).toMatchObject({ traitType: 'Hat', count: 3 })
    // очки Cap = ln(2/3) − m ≈ −0.2747; взвешенная сумма очков типа = 0
    expect(capStat.score).toBeCloseTo(-0.27465, 4)
  })

  it('повторный request во время работы — второй запуск не создаётся', async () => {
    const db = openDb(':memory:')
    const provider = new FakeProvider([[raw('m1', 'X #1', { A: '1' })]])
    const indexer = makeIndexer(db, provider)
    indexer.request(ADDR)
    indexer.request(ADDR)
    await indexer.idle()
    expect(provider.calls).toBe(1)
  })

  it('ноль ассетов — error с человеческим сообщением', async () => {
    const db = openDb(':memory:')
    const indexer = makeIndexer(db, new FakeProvider([]))
    indexer.request(ADDR)
    await indexer.idle()
    const c = getCollection(db, ADDR)!
    expect(c.status).toBe('error')
    expect(c.errorMessage).toContain('не найдена')
  })

  it('ProviderUnavailableError — error с сообщением провайдера', async () => {
    const db = openDb(':memory:')
    const indexer = makeIndexer(
      db,
      new FakeProvider([], new ProviderUnavailableError('Helius недоступен после 3 попыток'))
    )
    indexer.request(ADDR)
    await indexer.idle()
    expect(getCollection(db, ADDR)!.errorMessage).toContain('Helius недоступен')
  })

  it('ошибка при обновлении готовой коллекции не трогает старые данные', async () => {
    const db = openDb(':memory:')
    const ok = makeIndexer(db, new FakeProvider([[raw('m1', 'X #1', { A: '1' })]]))
    ok.request(ADDR)
    await ok.idle()
    const bad = makeIndexer(db, new FakeProvider([], new ProviderUnavailableError('сбой')))
    bad.request(ADDR)
    await bad.idle()
    expect(getCollection(db, ADDR)).toMatchObject({ status: 'ready', refreshing: false })
    expect(getNft(db, ADDR, 'm1')).not.toBeNull()
  })

  it('коллекция без трейтов — ready с пустой статистикой', async () => {
    const db = openDb(':memory:')
    const indexer = makeIndexer(db, new FakeProvider([[raw('m1', 'X #1', {})]]))
    indexer.request(ADDR)
    await indexer.idle()
    expect(getCollection(db, ADDR)!.status).toBe('ready')
    expect(traitStats(db, ADDR)).toEqual([])
  })
})
