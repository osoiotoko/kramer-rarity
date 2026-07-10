import { describe, expect, it } from 'vitest'
import { thumb } from './img'

describe('thumb', () => {
  it('вставляет ширину в Cloudflare-URL хелиусовского CDN', () => {
    expect(
      thumb('https://cdn.helius-rpc.com/cdn-cgi/image//https://x/1.png', 160)
    ).toBe('https://cdn.helius-rpc.com/cdn-cgi/image/w=160,fit=cover/https://x/1.png')
  })
  it('обычный URL возвращает как есть', () => {
    expect(thumb('https://x/1.png', 160)).toBe('https://x/1.png')
  })
  it('пустая строка — как есть', () => {
    expect(thumb('', 160)).toBe('')
  })
})
