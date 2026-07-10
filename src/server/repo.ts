import type { DB } from './db.js'
import type { TraitGroupStat } from '../core/kramer.js'

export interface CollectionRow {
  address: string
  name: string | null
  itemCount: number | null
  status: 'fetching' | 'computing' | 'ready' | 'error'
  errorMessage: string | null
  loadedCount: number
  refreshing: boolean
  fetchedAt: string | null
  refreshRequestedAt: string | null
}

const REFRESH_COOLDOWN_MS = 24 * 60 * 60 * 1000

function mapCollection(r: Record<string, unknown>): CollectionRow {
  return {
    address: r.address as string,
    name: (r.name as string | null) ?? null,
    itemCount: (r.item_count as number | null) ?? null,
    status: r.status as CollectionRow['status'],
    errorMessage: (r.error_message as string | null) ?? null,
    loadedCount: r.loaded_count as number,
    refreshing: r.refreshing === 1,
    fetchedAt: (r.fetched_at as string | null) ?? null,
    refreshRequestedAt: (r.refresh_requested_at as string | null) ?? null,
  }
}

export function getCollection(db: DB, address: string): CollectionRow | null {
  const r = db.prepare('SELECT * FROM collections WHERE address = ?').get(address) as
    | Record<string, unknown>
    | undefined
  return r ? mapCollection(r) : null
}

export function startIndexing(db: DB, address: string): void {
  const existing = getCollection(db, address)
  if (!existing) {
    db.prepare(`INSERT INTO collections (address, status) VALUES (?, 'fetching')`).run(address)
    return
  }
  if (existing.status === 'ready') {
    db.prepare(
      `UPDATE collections SET refreshing = 1, error_message = NULL, loaded_count = 0 WHERE address = ?`
    ).run(address)
    return
  }
  db.prepare(
    `UPDATE collections SET status = 'fetching', refreshing = 0, error_message = NULL, loaded_count = 0 WHERE address = ?`
  ).run(address)
}

export function setProgress(db: DB, address: string, loaded: number): void {
  db.prepare('UPDATE collections SET loaded_count = ? WHERE address = ?').run(loaded, address)
}

export function setComputing(db: DB, address: string): void {
  db.prepare(
    `UPDATE collections SET status = CASE WHEN refreshing = 1 THEN status ELSE 'computing' END WHERE address = ?`
  ).run(address)
}

export function setError(db: DB, address: string, message: string): void {
  db.prepare(
    `UPDATE collections SET
       status = CASE WHEN refreshing = 1 THEN status ELSE 'error' END,
       refreshing = 0,
       error_message = ?,
       refresh_requested_at = NULL
     WHERE address = ?`
  ).run(message, address)
}

/**
 * Восстановление после рестарта сервера: строки, застрявшие в 'fetching'/'computing'
 * (индексация шла в памяти процесса и была прервана), переводим в 'error';
 * строки с refreshing=1 (фоновое обновление уже готовой коллекции) возвращаем
 * в спокойное состояние refreshing=0, не трогая их status='ready' и данные.
 */
export function recoverStaleCollections(db: DB): void {
  const message = 'Расчёт был прерван перезапуском сервера — попробуйте снова.'
  db.prepare(
    `UPDATE collections SET
       status = CASE WHEN status IN ('fetching', 'computing') THEN 'error' ELSE status END,
       refreshing = 0,
       refresh_requested_at = NULL,
       error_message = CASE
         WHEN status IN ('fetching', 'computing') OR refreshing = 1 THEN ?
         ELSE error_message
       END
     WHERE status IN ('fetching', 'computing') OR refreshing = 1`
  ).run(message)
}

export function markRefreshRequested(db: DB, address: string, nowIso: string): boolean {
  const c = getCollection(db, address)
  if (!c) return false
  if (
    c.refreshRequestedAt !== null &&
    Date.parse(nowIso) - Date.parse(c.refreshRequestedAt) < REFRESH_COOLDOWN_MS
  ) {
    return false
  }
  db.prepare('UPDATE collections SET refresh_requested_at = ? WHERE address = ?').run(
    nowIso,
    address
  )
  return true
}

export function listReady(db: DB, limit: number): CollectionRow[] {
  const rows = db
    .prepare(`SELECT * FROM collections WHERE status = 'ready' ORDER BY fetched_at DESC LIMIT ?`)
    .all(limit) as Array<Record<string, unknown>>
  return rows.map(mapCollection)
}

export interface StoredNft {
  mint: string
  name: string
  image: string
  traits: Record<string, string>
  score: number
  rank: number
}

function mapNft(r: Record<string, unknown>): StoredNft {
  return {
    mint: r.mint as string,
    name: r.name as string,
    image: r.image as string,
    traits: JSON.parse(r.traits as string) as Record<string, string>,
    score: r.score as number,
    rank: r.rank as number,
  }
}

export function saveResult(
  db: DB,
  address: string,
  name: string | null,
  nfts: StoredNft[],
  stats: TraitGroupStat[],
  nowIso: string
): void {
  const insertNft = db.prepare(
    `INSERT INTO nfts (collection_address, mint, name, image, traits, score, rank)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  )
  const insertStat = db.prepare(
    `INSERT INTO trait_stats (collection_address, trait_type, value, count, score)
     VALUES (?, ?, ?, ?, ?)`
  )
  // Синхронная транзакция блокирует event loop (~секунды на 100к NFT) — осознанный
  // компромисс пути А: простота важнее пропускной способности при текущих масштабах.
  db.transaction(() => {
    db.prepare('DELETE FROM nfts WHERE collection_address = ?').run(address)
    db.prepare('DELETE FROM trait_stats WHERE collection_address = ?').run(address)
    for (const n of nfts) {
      insertNft.run(address, n.mint, n.name, n.image, JSON.stringify(n.traits), n.score, n.rank)
    }
    for (const s of stats) {
      insertStat.run(address, s.traitType, s.value ?? '', s.count, s.score)
    }
    db.prepare(
      `UPDATE collections SET
         status = 'ready', refreshing = 0, error_message = NULL,
         name = ?, item_count = ?, loaded_count = ?, fetched_at = ?
       WHERE address = ?`
    ).run(name, nfts.length, nfts.length, nowIso, address)
  })()
}

function escapeLike(q: string): string {
  return q.replace(/[\\%_]/g, '\\$&')
}

export function pageNfts(
  db: DB,
  address: string,
  opts: { page: number; pageSize: number; q: string }
): { rows: StoredNft[]; total: number } {
  const like = `%${escapeLike(opts.q)}%`
  const where = `collection_address = ? AND name LIKE ? ESCAPE '\\'`
  const total = (
    db.prepare(`SELECT COUNT(*) AS n FROM nfts WHERE ${where}`).get(address, like) as { n: number }
  ).n
  const rows = db
    .prepare(`SELECT * FROM nfts WHERE ${where} ORDER BY rank, mint LIMIT ? OFFSET ?`)
    .all(address, like, opts.pageSize, (opts.page - 1) * opts.pageSize) as Array<
    Record<string, unknown>
  >
  return { rows: rows.map(mapNft), total }
}

export function getNft(db: DB, address: string, mint: string): StoredNft | null {
  const r = db
    .prepare('SELECT * FROM nfts WHERE collection_address = ? AND mint = ?')
    .get(address, mint) as Record<string, unknown> | undefined
  return r ? mapNft(r) : null
}

export function traitStats(db: DB, address: string): TraitGroupStat[] {
  const rows = db
    .prepare(
      `SELECT trait_type, value, count, score FROM trait_stats
       WHERE collection_address = ? ORDER BY trait_type, score DESC`
    )
    .all(address) as Array<{ trait_type: string; value: string; count: number; score: number }>
  return rows.map((r) => ({
    traitType: r.trait_type,
    value: r.value === '' ? null : r.value,
    count: r.count,
    score: r.score,
  }))
}

// Диапазон очков коллекции — для рарити-бара (положение карточки от min до max).
export function scoreRange(db: DB, address: string): { min: number; max: number } {
  const r = db
    .prepare('SELECT MIN(score) AS min, MAX(score) AS max FROM nfts WHERE collection_address = ?')
    .get(address) as { min: number | null; max: number | null }
  return { min: r.min ?? 0, max: r.max ?? 1 }
}
