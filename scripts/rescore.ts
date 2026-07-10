// Пересчёт всех готовых коллекций ТЕКУЩИМ ядром из сырых трейтов в базе —
// без похода в Helius. Нужен при смене формулы/шкалы (например, переход на
// «очки редкости»). Использование: npx tsx scripts/rescore.ts [путь к kramer.db]
import Database from 'better-sqlite3'
import { computeKramer, type NftInput } from '../src/core/kramer.js'

const dbPath = process.argv[2] ?? 'data/kramer.db'
const db = new Database(dbPath)

const collections = db
  .prepare("SELECT address, name FROM collections WHERE status = 'ready'")
  .all() as { address: string; name: string | null }[]

if (collections.length === 0) {
  console.log('Готовых коллекций нет — пересчитывать нечего.')
  process.exit(0)
}

const updateNft = db.prepare(
  'UPDATE nfts SET score = ?, rank = ? WHERE collection_address = ? AND mint = ?'
)
const insertStat = db.prepare(
  `INSERT INTO trait_stats (collection_address, trait_type, value, count, score)
   VALUES (?, ?, ?, ?, ?)`
)

for (const col of collections) {
  const rows = db
    .prepare('SELECT mint, traits FROM nfts WHERE collection_address = ?')
    .all(col.address) as { mint: string; traits: string }[]
  const nfts: NftInput[] = rows.map((r) => ({ id: r.mint, traits: JSON.parse(r.traits) }))
  const result = computeKramer(nfts, { aggregate: 'points' })
  db.transaction(() => {
    for (const n of result.nfts) updateNft.run(n.score, n.rank, col.address, n.id)
    db.prepare('DELETE FROM trait_stats WHERE collection_address = ?').run(col.address)
    for (const s of result.traitStats) {
      insertStat.run(col.address, s.traitType, s.value ?? '', s.count, s.score)
    }
  })()
  const top = result.nfts[0]
  console.log(
    `${col.name ?? col.address}: ${nfts.length} NFT пересчитано; топ ${top.id.slice(0, 6)}… = ${top.score.toFixed(2)} очков`
  )
}
console.log('Готово.')
