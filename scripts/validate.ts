import { computeKramer, type NftInput } from '../src/core/kramer.js'
import { HeliusProvider } from '../src/providers/helius.js'
import {
  CollectionTooLargeError,
  ProviderUnavailableError,
  type RawNft,
} from '../src/providers/types.js'

const address = process.argv[2]
const apiKey = process.env.HELIUS_API_KEY

if (!address || !apiKey) {
  console.error(
    'Использование: HELIUS_API_KEY=<ключ> npx tsx scripts/validate.ts <адрес коллекции> [--json]'
  )
  console.error(
    'Ключ можно положить в .env и запускать: node --env-file=.env node_modules/.bin/tsx scripts/validate.ts <адрес>'
  )
  process.exit(1)
}

const provider = new HeliusProvider(apiKey)
const all: RawNft[] = []
try {
  for await (const page of provider.fetchCollection(address, (loaded) => {
    console.error(`загружено ${loaded} NFT…`)
  })) {
    all.push(...page)
  }
} catch (err) {
  if (err instanceof ProviderUnavailableError || err instanceof CollectionTooLargeError) {
    console.error(err.message)
    process.exit(1)
  }
  throw err
}

if (all.length === 0) {
  console.error('Коллекция не найдена или в ней нет ассетов — проверьте, что это адрес коллекции.')
  process.exit(1)
}

const result = computeKramer(all.map((n): NftInput => ({ id: n.mint, traits: n.traits })))

if (result.traitStats.length === 0) {
  console.error('В коллекции нет трейтов — считать нечего.')
  process.exit(1)
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(result, null, 2))
  process.exit(0)
}

const groupsByType = new Map<string, number>()
for (const stat of result.traitStats) {
  groupsByType.set(stat.traitType, (groupsByType.get(stat.traitType) ?? 0) + 1)
}

console.log(`\nNFT: ${all.length}; типов трейтов: ${groupsByType.size}`)
for (const [type, groups] of groupsByType) {
  console.log(`  ${type}: ${groups} групп`)
}

const nameByMint = new Map(all.map((n) => [n.mint, n.name]))
console.log('\nТоп-20 по Крамеру:')
for (const nft of result.nfts.slice(0, 20)) {
  console.log(`  #${nft.rank}  ${nft.score.toFixed(4)}  ${nameByMint.get(nft.id)}  (${nft.id})`)
}
