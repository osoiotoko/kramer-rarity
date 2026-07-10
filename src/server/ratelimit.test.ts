import { describe, expect, it } from 'vitest'
import { RateLimiter } from './ratelimit.js'

describe('RateLimiter', () => {
  it('пускает limit раз в окно, дальше отказ, после окна снова пускает', () => {
    const rl = new RateLimiter(3, 1000)
    expect(rl.allow('ip', 0)).toBe(true)
    expect(rl.allow('ip', 100)).toBe(true)
    expect(rl.allow('ip', 200)).toBe(true)
    expect(rl.allow('ip', 300)).toBe(false)
    expect(rl.allow('ip', 1100)).toBe(true) // событие t=0 вышло из окна
  })

  it('ключи независимы', () => {
    const rl = new RateLimiter(1, 1000)
    expect(rl.allow('a', 0)).toBe(true)
    expect(rl.allow('b', 0)).toBe(true)
    expect(rl.allow('a', 1)).toBe(false)
  })
})
