import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

export type DB = Database.Database

const SCHEMA = `
CREATE TABLE IF NOT EXISTS collections (
  address TEXT PRIMARY KEY,
  network TEXT NOT NULL DEFAULT 'solana',
  name TEXT,
  item_count INTEGER,
  status TEXT NOT NULL,
  error_message TEXT,
  loaded_count INTEGER NOT NULL DEFAULT 0,
  refreshing INTEGER NOT NULL DEFAULT 0,
  fetched_at TEXT,
  refresh_requested_at TEXT
);
CREATE TABLE IF NOT EXISTS nfts (
  collection_address TEXT NOT NULL,
  mint TEXT NOT NULL,
  name TEXT NOT NULL,
  image TEXT NOT NULL,
  traits TEXT NOT NULL,
  score REAL NOT NULL,
  rank INTEGER NOT NULL,
  PRIMARY KEY (collection_address, mint)
);
CREATE INDEX IF NOT EXISTS idx_nfts_rank ON nfts(collection_address, rank);
CREATE TABLE IF NOT EXISTS trait_stats (
  collection_address TEXT NOT NULL,
  trait_type TEXT NOT NULL,
  value TEXT NOT NULL,
  count INTEGER NOT NULL,
  score REAL NOT NULL,
  PRIMARY KEY (collection_address, trait_type, value)
);
`

export function openDb(path: string): DB {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true })
  const db = new Database(path)
  db.pragma('journal_mode = WAL')
  db.exec(SCHEMA)
  return db
}
