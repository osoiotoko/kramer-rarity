export interface RawNft {
  mint: string
  name: string
  image: string
  traits: Record<string, string>
}

export interface TraitProvider {
  fetchCollection(
    address: string,
    onProgress?: (loaded: number) => void
  ): AsyncGenerator<RawNft[], void, void>
}

export interface CollectionResolver {
  // адрес отдельной NFT → адрес её коллекции; null, если это не NFT
  // с коллекцией или запрос не удался (метод только для подсказки, не бросает)
  resolveNftCollection(address: string): Promise<string | null>
}

export class ProviderUnavailableError extends Error {}
export class CollectionTooLargeError extends Error {}
