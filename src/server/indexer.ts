import { computeKramer, type NftInput } from '../core/kramer.js'
import {
  CollectionTooLargeError,
  ProviderUnavailableError,
  type RawNft,
  type TraitProvider,
} from '../providers/types.js'
import type { DB } from './db.js'
import {
  saveResult,
  setComputing,
  setError,
  setProgress,
  startIndexing,
  type StoredNft,
} from './repo.js'

export interface IndexerOptions {
  db: DB
  provider: TraitProvider
  concurrency?: number
  now?: () => string
}

function collectionName(all: RawNft[]): string | null {
  const stripped = all[0].name.replace(/\s*#\d+\s*$/, '').trim()
  return stripped === '' ? null : stripped
}

export class Indexer {
  private queue: string[] = []
  private active = new Map<string, Promise<void>>()
  private readonly concurrency: number
  private readonly now: () => string

  constructor(private opts: IndexerOptions) {
    this.concurrency = Math.max(1, opts.concurrency ?? 2)
    this.now = opts.now ?? (() => new Date().toISOString())
  }

  request(address: string): void {
    if (this.active.has(address) || this.queue.includes(address)) return
    startIndexing(this.opts.db, address)
    this.queue.push(address)
    this.pump()
  }

  async idle(): Promise<void> {
    while (this.active.size > 0 || this.queue.length > 0) {
      await Promise.allSettled([...this.active.values()])
    }
  }

  private pump(): void {
    while (this.active.size < this.concurrency && this.queue.length > 0) {
      const address = this.queue.shift()!
      const job = this.run(address).finally(() => {
        this.active.delete(address)
        this.pump()
      })
      this.active.set(address, job)
    }
  }

  private async run(address: string): Promise<void> {
    const db = this.opts.db
    try {
      const all: RawNft[] = []
      for await (const page of this.opts.provider.fetchCollection(address, (loaded) =>
        setProgress(db, address, loaded)
      )) {
        all.push(...page)
      }
      if (all.length === 0) {
        setError(
          db,
          address,
          'Коллекция не найдена или в ней нет ассетов — проверьте, что это адрес коллекции.'
        )
        return
      }
      setComputing(db, address)
      // Kramer v2 в шкале «очков редкости»: сумма центрированных логарифмов;
      // 0 = типичная карточка коллекции, плюс — реже, минус — обычнее; очки
      // трейтов (trait_stats) складываются в итог NFT. Ранги те же, что у
      // 'geometric'. Подача метода и история: docs/METHOD.md.
      const result = computeKramer(
        all.map((n): NftInput => ({ id: n.mint, traits: n.traits })),
        { aggregate: 'points' }
      )
      const byMint = new Map(all.map((n) => [n.mint, n]))
      const stored: StoredNft[] = result.nfts.map((s) => {
        const rawNft = byMint.get(s.id)!
        return {
          mint: s.id,
          name: rawNft.name,
          image: rawNft.image,
          traits: rawNft.traits,
          score: s.score,
          rank: s.rank,
        }
      })
      saveResult(db, address, collectionName(all), stored, result.traitStats, this.now())
    } catch (e) {
      if (e instanceof ProviderUnavailableError || e instanceof CollectionTooLargeError) {
        setError(db, address, e.message)
      } else {
        console.error('indexer:', e)
        setError(db, address, 'Внутренняя ошибка при расчёте — попробуйте позже.')
      }
    }
  }
}
