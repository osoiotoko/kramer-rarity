import { afterEach, describe, expect, it, vi } from 'vitest'
import { HeliusProvider } from './helius.js'
import { CollectionTooLargeError, ProviderUnavailableError } from './types.js'
import type { RawNft } from './types.js'

function dasResponse(items: unknown[]): Response {
  return new Response(JSON.stringify({ jsonrpc: '2.0', id: 'kramer', result: { items } }))
}

function asset(id: string, attributes?: unknown) {
  return {
    id,
    content: {
      metadata: { name: `NFT ${id}`, attributes },
      links: { image: `https://img.example/${id}.png` },
    },
  }
}

async function collectAll(provider: HeliusProvider): Promise<RawNft[]> {
  const all: RawNft[] = []
  for await (const page of provider.fetchCollection('C0LLect1onAddr')) {
    all.push(...page)
  }
  return all
}

function makeProvider() {
  return new HeliusProvider('test-key', { retryDelayMs: 0 })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('resolveNftCollection', () => {
  function assetResponse(result: unknown): Response {
    return new Response(JSON.stringify({ jsonrpc: '2.0', id: 'kramer', result }))
  }

  it('возвращает адрес коллекции из grouping', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          assetResponse({
            id: 'mint1',
            grouping: [{ group_key: 'collection', group_value: 'COLL111' }],
          })
        )
      )
    )
    expect(await makeProvider().resolveNftCollection('mint1')).toBe('COLL111')
  })

  it('нет группы collection — null', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(assetResponse({ id: 'mint1', grouping: [] })))
    )
    expect(await makeProvider().resolveNftCollection('mint1')).toBeNull()
  })

  it('HTTP 500 или сетевая ошибка — null, без ретраев', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('oops', { status: 500 })))
    vi.stubGlobal('fetch', fetchMock)
    expect(await makeProvider().resolveNftCollection('mint1')).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('HeliusProvider', () => {
  it('маппит ассеты: mint, имя, картинка, трейты; дубликат типа — первое значение; числа — строками', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          dasResponse([
            asset('m1', [
              { trait_type: 'Hat', value: 'Crown' },
              { trait_type: 'Hat', value: 'Cap' },
              { trait_type: 'Level', value: 5 },
            ]),
            asset('m2', undefined),
          ])
        )
      )
    )
    const nfts = await collectAll(makeProvider())
    expect(nfts).toEqual([
      {
        mint: 'm1',
        name: 'NFT m1',
        image: 'https://img.example/m1.png',
        traits: { Hat: 'Crown', Level: '5' },
      },
      { mint: 'm2', name: 'NFT m2', image: 'https://img.example/m2.png', traits: {} },
    ])
  })

  it('пагинация: полная страница из 1000 → запрашивается страница 2', async () => {
    const fullPage = Array.from({ length: 1000 }, (_, i) => asset(`a${i}`))
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => Promise.resolve(dasResponse(fullPage)))
      .mockImplementationOnce(() => Promise.resolve(dasResponse([asset('last')])))
    vi.stubGlobal('fetch', fetchMock)
    const nfts = await collectAll(makeProvider())
    expect(nfts).toHaveLength(1001)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body)
    expect(secondBody.params.page).toBe(2)
  })

  it('ретраи: две ошибки 500, третья попытка успешна', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() => Promise.resolve(new Response('oops', { status: 500 })))
      .mockImplementationOnce(() => Promise.resolve(new Response('oops', { status: 500 })))
      .mockImplementationOnce(() => Promise.resolve(dasResponse([asset('m1')])))
    vi.stubGlobal('fetch', fetchMock)
    const nfts = await collectAll(makeProvider())
    expect(nfts).toHaveLength(1)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('три ошибки подряд — ProviderUnavailableError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(new Response('oops', { status: 500 })))
    )
    await expect(collectAll(makeProvider())).rejects.toBeInstanceOf(ProviderUnavailableError)
  })

  it('пустая коллекция — ни одной страницы', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(dasResponse([])))
    )
    expect(await collectAll(makeProvider())).toEqual([])
  })

  it('потолок 100 000 NFT — CollectionTooLargeError', async () => {
    const fullPage = Array.from({ length: 1000 }, (_, i) => asset(`a${i}`))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(dasResponse(fullPage)))
    )
    await expect(collectAll(makeProvider())).rejects.toBeInstanceOf(CollectionTooLargeError)
  })

  it('прогресс: onProgress получает накопленное число', async () => {
    const fetchMock = vi
      .fn()
      .mockImplementationOnce(() =>
        Promise.resolve(dasResponse(Array.from({ length: 1000 }, (_, i) => asset(`a${i}`))))
      )
      .mockImplementationOnce(() => Promise.resolve(dasResponse([asset('last')])))
    vi.stubGlobal('fetch', fetchMock)
    const progress: number[] = []
    const provider = makeProvider()
    for await (const _page of provider.fetchCollection('C0LLect1onAddr', (n) => progress.push(n))) {
      // просто вычитываем
    }
    expect(progress).toEqual([1000, 1001])
  })

  it('прототипное имя типа трейта ("toString") не выбрасывается', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() =>
        Promise.resolve(
          dasResponse([asset('m1', [{ trait_type: 'toString', value: 'X' }])])
        )
      )
    )
    const nfts = await collectAll(makeProvider())
    expect(nfts[0].traits).toEqual({ toString: 'X' })
  })

  it('image берётся из files[].cdn_uri, если он есть', async () => {
    const withCdn = {
      id: 'm9',
      content: {
        metadata: { name: 'NFT m9' },
        links: { image: 'https://origin.example/m9.png' },
        files: [
          { uri: 'https://origin.example/m9.png', cdn_uri: 'https://cdn.helius-rpc.com/cdn-cgi/image//https://origin.example/m9.png' },
        ],
      },
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(dasResponse([withCdn])))
    )
    const nfts = await collectAll(makeProvider())
    expect(nfts[0].image).toBe(
      'https://cdn.helius-rpc.com/cdn-cgi/image//https://origin.example/m9.png'
    )
  })

  it('если первым в files идёт видео — берётся cdn_uri файла, совпадающего с links.image', async () => {
    const withVideoFirst = {
      id: 'm10',
      content: {
        metadata: { name: 'NFT m10' },
        links: { image: 'https://origin.example/m10.png' },
        files: [
          { uri: 'https://origin.example/m10.mp4', cdn_uri: 'https://cdn.helius-rpc.com/cdn-cgi/image//https://origin.example/m10.mp4' },
          { uri: 'https://origin.example/m10.png', cdn_uri: 'https://cdn.helius-rpc.com/cdn-cgi/image//https://origin.example/m10.png' },
        ],
      },
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(dasResponse([withVideoFirst])))
    )
    const nfts = await collectAll(makeProvider())
    expect(nfts[0].image).toBe(
      'https://cdn.helius-rpc.com/cdn-cgi/image//https://origin.example/m10.png'
    )
  })

  it('пустая строка в cdn_uri не убивает фолбэк на links.image', async () => {
    const withEmptyCdn = {
      id: 'm11',
      content: {
        metadata: { name: 'NFT m11' },
        links: { image: 'https://origin.example/m11.png' },
        files: [{ uri: 'https://origin.example/m11.png', cdn_uri: '' }],
      },
    }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => Promise.resolve(dasResponse([withEmptyCdn])))
    )
    const nfts = await collectAll(makeProvider())
    expect(nfts[0].image).toBe('https://origin.example/m11.png')
  })
})
