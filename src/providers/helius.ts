import {
  CollectionTooLargeError,
  ProviderUnavailableError,
  type CollectionResolver,
  type RawNft,
  type TraitProvider,
} from './types.js'

const PAGE_LIMIT = 1000
const MAX_RETRIES = 3
const MAX_COLLECTION_SIZE = 100_000

interface HeliusOptions {
  baseUrl?: string
  retryDelayMs?: number
}

export class HeliusProvider implements TraitProvider, CollectionResolver {
  private readonly baseUrl: string
  private readonly retryDelayMs: number

  constructor(
    private readonly apiKey: string,
    opts: HeliusOptions = {}
  ) {
    this.baseUrl = opts.baseUrl ?? 'https://mainnet.helius-rpc.com'
    this.retryDelayMs = opts.retryDelayMs ?? 1000
  }

  async *fetchCollection(
    address: string,
    onProgress?: (loaded: number) => void
  ): AsyncGenerator<RawNft[], void, void> {
    let page = 1
    let loaded = 0
    while (true) {
      const items = await this.fetchPage(address, page)
      if (items.length === 0) return
      loaded += items.length
      if (loaded > MAX_COLLECTION_SIZE) {
        throw new CollectionTooLargeError(
          `Коллекция больше ${MAX_COLLECTION_SIZE} NFT — пока не поддерживается`
        )
      }
      onProgress?.(loaded)
      yield items.map(mapAsset)
      if (items.length < PAGE_LIMIT) return
      page++
    }
  }

  async resolveNftCollection(address: string): Promise<string | null> {
    try {
      const res = await fetch(`${this.baseUrl}/?api-key=${encodeURIComponent(this.apiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 'kramer',
          method: 'getAsset',
          params: { id: address },
        }),
      })
      if (!res.ok) return null
      const body = (await res.json()) as {
        result?: { grouping?: Array<{ group_key?: string; group_value?: string }> }
      }
      const group = body.result?.grouping?.find((g) => g.group_key === 'collection')
      if (typeof group?.group_value !== 'string' || group.group_value === address) return null
      return group.group_value
    } catch {
      return null
    }
  }

  private async fetchPage(address: string, page: number): Promise<unknown[]> {
    let lastError: unknown
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const res = await fetch(`${this.baseUrl}/?api-key=${encodeURIComponent(this.apiKey)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 'kramer',
            method: 'getAssetsByGroup',
            params: { groupKey: 'collection', groupValue: address, page, limit: PAGE_LIMIT },
          }),
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const body = (await res.json()) as {
          error?: { message?: string }
          result?: { items?: unknown[] }
        }
        if (body.error) throw new Error(`DAS: ${body.error.message ?? 'unknown error'}`)
        return body.result?.items ?? []
      } catch (e) {
        lastError = e
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, this.retryDelayMs * attempt))
        }
      }
    }
    throw new ProviderUnavailableError(
      `Helius недоступен после ${MAX_RETRIES} попыток: ${String(lastError)}`
    )
  }
}

interface DasAsset {
  id: string
  content?: {
    metadata?: { name?: string; attributes?: Array<{ trait_type?: unknown; value?: unknown }> }
    links?: { image?: string }
    files?: Array<{ uri?: string; cdn_uri?: string }>
  }
}

function mapAsset(raw: unknown): RawNft {
  const asset = raw as DasAsset
  const traits: Record<string, string> = {}
  for (const attr of asset.content?.metadata?.attributes ?? []) {
    if (typeof attr?.trait_type !== 'string' || attr.value == null) continue
    if (Object.hasOwn(traits, attr.trait_type)) continue // дубликат типа — первое значение
    traits[attr.trait_type] = String(attr.value)
  }
  // CDN-вариант картинки: сперва файл, совпадающий с links.image (в files
  // может первым идти видео/анимация), иначе первый файл с непустым cdn_uri.
  const files = asset.content?.files ?? []
  const linksImage = asset.content?.links?.image
  const cdn =
    files.find((f) => f?.cdn_uri && f.uri === linksImage)?.cdn_uri ??
    files.find((f) => f?.cdn_uri)?.cdn_uri
  return {
    mint: asset.id,
    name: asset.content?.metadata?.name ?? asset.id,
    image: cdn ?? linksImage ?? '',
    traits,
  }
}
