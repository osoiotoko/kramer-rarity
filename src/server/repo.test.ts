import { describe, expect, it, beforeEach } from 'vitest'
import { openDb, type DB } from './db.js'
import {
  getCollection,
  listReady,
  markRefreshRequested,
  recoverStaleCollections,
  setComputing,
  setError,
  setProgress,
  startIndexing,
  saveResult,
  pageNfts,
  getNft,
  traitStats,
  type StoredNft,
} from './repo.js'

const ADDR = 'J1S9H3QjnRtBbbuD4HjPV6RpRhwuk4zKbxsnCHuTgh9w'

describe('repo: коллекции', () => {
  let db: DB
  beforeEach(() => {
    db = openDb(':memory:')
  })

  it('неизвестная коллекция — null', () => {
    expect(getCollection(db, ADDR)).toBeNull()
  })

  it('startIndexing создаёт fetching, прогресс и computing двигаются', () => {
    startIndexing(db, ADDR)
    expect(getCollection(db, ADDR)).toMatchObject({
      address: ADDR,
      status: 'fetching',
      loadedCount: 0,
      refreshing: false,
    })
    setProgress(db, ADDR, 1000)
    expect(getCollection(db, ADDR)!.loadedCount).toBe(1000)
    setComputing(db, ADDR)
    expect(getCollection(db, ADDR)!.status).toBe('computing')
  })

  it('setError на первом расчёте — статус error с сообщением', () => {
    startIndexing(db, ADDR)
    setError(db, ADDR, 'источник недоступен')
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'error',
      errorMessage: 'источник недоступен',
    })
  })

  it('startIndexing после error перезапускает fetching', () => {
    startIndexing(db, ADDR)
    setError(db, ADDR, 'x')
    startIndexing(db, ADDR)
    expect(getCollection(db, ADDR)).toMatchObject({ status: 'fetching', errorMessage: null })
  })

  it('обновление готовой: refreshing=1, статус остаётся ready; ошибка не портит данные', () => {
    db.prepare(
      `INSERT INTO collections (address, status, loaded_count, refreshing, fetched_at)
       VALUES (?, 'ready', 5, 0, '2026-07-01T00:00:00Z')`
    ).run(ADDR)
    startIndexing(db, ADDR)
    expect(getCollection(db, ADDR)).toMatchObject({ status: 'ready', refreshing: true })
    setComputing(db, ADDR)
    expect(getCollection(db, ADDR)!.status).toBe('ready')
    setError(db, ADDR, 'сбой')
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'ready',
      refreshing: false,
      errorMessage: 'сбой',
    })
  })

  it('markRefreshRequested: кулдаун 24 часа', () => {
    startIndexing(db, ADDR)
    expect(markRefreshRequested(db, ADDR, '2026-07-05T10:00:00.000Z')).toBe(true)
    expect(markRefreshRequested(db, ADDR, '2026-07-05T23:00:00.000Z')).toBe(false)
    expect(markRefreshRequested(db, ADDR, '2026-07-06T10:00:00.001Z')).toBe(true)
  })

  it('setError сбрасывает refresh_requested_at — неудачный запуск не сжигает кулдаун', () => {
    startIndexing(db, ADDR)
    expect(markRefreshRequested(db, ADDR, '2026-07-05T10:00:00.000Z')).toBe(true)
    setError(db, ADDR, 'сбой')
    expect(markRefreshRequested(db, ADDR, '2026-07-05T10:00:01.000Z')).toBe(true)
  })

  it('recoverStaleCollections: fetching/computing → error с сообщением', () => {
    startIndexing(db, ADDR)
    setComputing(db, ADDR)
    recoverStaleCollections(db)
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'error',
      errorMessage: 'Расчёт был прерван перезапуском сервера — попробуйте снова.',
      refreshing: false,
    })
  })

  it('recoverStaleCollections: ready+refreshing=1 → ready, refreshing=false, есть сообщение', () => {
    db.prepare(
      `INSERT INTO collections (address, status, loaded_count, refreshing, fetched_at, refresh_requested_at)
       VALUES (?, 'ready', 5, 1, '2026-07-01T00:00:00Z', '2026-07-05T10:00:00.000Z')`
    ).run(ADDR)
    recoverStaleCollections(db)
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'ready',
      refreshing: false,
      errorMessage: 'Расчёт был прерван перезапуском сервера — попробуйте снова.',
    })
    // прерванный рефреш не должен сжигать суточный кулдаун
    expect(markRefreshRequested(db, ADDR, '2026-07-05T11:00:00.000Z')).toBe(true)
  })

  it('listReady возвращает только ready, свежие первыми', () => {
    db.prepare(
      `INSERT INTO collections (address, status, loaded_count, refreshing, fetched_at, name)
       VALUES ('A111111111111111111111111111111111111111111', 'ready', 0, 0, '2026-07-01T00:00:00Z', 'Старая'),
              ('B111111111111111111111111111111111111111111', 'ready', 0, 0, '2026-07-03T00:00:00Z', 'Новая'),
              ('C111111111111111111111111111111111111111111', 'error', 0, 0, NULL, NULL)`
    ).run()
    const rows = listReady(db, 10)
    expect(rows.map((r) => r.name)).toEqual(['Новая', 'Старая'])
  })
})

function nft(mint: string, name: string, rank: number, score: number): StoredNft {
  return { mint, name, image: `https://img/${mint}.png`, traits: { Hat: 'Cap' }, score, rank }
}

describe('repo: результаты', () => {
  let db: DB
  beforeEach(() => {
    db = openDb(':memory:')
    startIndexing(db, ADDR)
  })

  it('saveResult делает ready и сохраняет всё; повторный save заменяет данные', () => {
    saveResult(db, ADDR, 'Тест', [nft('m1', 'Тест #1', 1, 1.5)], [
      { traitType: 'Hat', value: 'Crown', count: 1, score: 1.5 },
      { traitType: 'Hat', value: null, count: 3, score: 0.5 },
    ], '2026-07-05T12:00:00Z')
    expect(getCollection(db, ADDR)).toMatchObject({
      status: 'ready',
      name: 'Тест',
      itemCount: 1,
      fetchedAt: '2026-07-05T12:00:00Z',
    })
    expect(traitStats(db, ADDR)).toEqual([
      { traitType: 'Hat', value: 'Crown', count: 1, score: 1.5 },
      { traitType: 'Hat', value: null, count: 3, score: 0.5 },
    ])
    saveResult(db, ADDR, 'Тест', [nft('m2', 'Тест #2', 1, 2), nft('m3', 'Тест #3', 2, 1)], [],
      '2026-07-06T12:00:00Z')
    expect(getNft(db, ADDR, 'm1')).toBeNull()
    expect(getCollection(db, ADDR)!.itemCount).toBe(2)
  })

  it('getNft возвращает трейты объектом', () => {
    saveResult(db, ADDR, null, [nft('m1', 'X #1', 1, 1)], [], '2026-07-05T12:00:00Z')
    expect(getNft(db, ADDR, 'm1')).toMatchObject({ mint: 'm1', traits: { Hat: 'Cap' } })
    expect(getNft(db, ADDR, 'нет')).toBeNull()
  })

  it('pageNfts: порядок по рангу, пагинация, total', () => {
    const many = Array.from({ length: 120 }, (_, i) => nft(`m${i}`, `X #${i}`, i + 1, 120 - i))
    saveResult(db, ADDR, null, many, [], '2026-07-05T12:00:00Z')
    const p1 = pageNfts(db, ADDR, { page: 1, pageSize: 50, q: '' })
    expect(p1.total).toBe(120)
    expect(p1.rows).toHaveLength(50)
    expect(p1.rows[0].rank).toBe(1)
    const p3 = pageNfts(db, ADDR, { page: 3, pageSize: 50, q: '' })
    expect(p3.rows).toHaveLength(20)
    expect(p3.rows[0].rank).toBe(101)
  })

  it('pageNfts: поиск по подстроке имени, регистр не важен, % экранируется', () => {
    saveResult(db, ADDR, null, [
      nft('m1', 'Mad Lads #523', 1, 2),
      nft('m2', 'Mad Lads #52', 2, 1.5),
      nft('m3', 'Другое 100%', 3, 1),
    ], [], '2026-07-05T12:00:00Z')
    expect(pageNfts(db, ADDR, { page: 1, pageSize: 50, q: '#523' }).rows.map((r) => r.mint)).toEqual(['m1'])
    expect(pageNfts(db, ADDR, { page: 1, pageSize: 50, q: 'mad lads' }).total).toBe(2)
    expect(pageNfts(db, ADDR, { page: 1, pageSize: 50, q: '100%' }).rows.map((r) => r.mint)).toEqual(['m3'])
  })

  it('pageNfts: не-ASCII имя находится по подстроке', () => {
    saveResult(db, ADDR, null, [nft('m1', 'Тестовые Котики #5', 1, 1)], [], '2026-07-05T12:00:00Z')
    expect(
      pageNfts(db, ADDR, { page: 1, pageSize: 50, q: 'Тестовые' }).rows.map((r) => r.mint)
    ).toEqual(['m1'])
  })
})
