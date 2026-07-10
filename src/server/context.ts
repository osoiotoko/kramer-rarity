import { HeliusProvider } from '../providers/helius.js'
import type { CollectionResolver } from '../providers/types.js'
import { openDb, type DB } from './db.js'
import { Indexer } from './indexer.js'
import { RateLimiter } from './ratelimit.js'
import { recoverStaleCollections } from './repo.js'

export interface AppContext {
  db: DB
  indexer: Indexer
  resolver: CollectionResolver
  startLimiter: RateLimiter
  globalLimiter: RateLimiter
}

const g = globalThis as { __kramerCtx?: AppContext }

export function getContext(): AppContext {
  if (!g.__kramerCtx) {
    const apiKey = process.env.HELIUS_API_KEY
    if (!apiKey) throw new Error('HELIUS_API_KEY не задан — положите ключ в .env')
    const db = openDb(process.env.DB_PATH ?? 'data/kramer.db')
    recoverStaleCollections(db)
    const provider = new HeliusProvider(apiKey)
    g.__kramerCtx = {
      db,
      indexer: new Indexer({ db, provider }),
      resolver: provider,
      startLimiter: new RateLimiter(3, 60 * 60 * 1000),
      globalLimiter: new RateLimiter(100, 24 * 60 * 60 * 1000),
    }
  }
  return g.__kramerCtx
}

export function setContextForTests(ctx: AppContext): void {
  g.__kramerCtx = ctx
}
