import { describe, expect, it } from 'vitest'
import { isSolanaAddress } from './validate.js'

describe('isSolanaAddress', () => {
  it('принимает реальный адрес', () => {
    expect(isSolanaAddress('J1S9H3QjnRtBbbuD4HjPV6RpRhwuk4zKbxsnCHuTgh9w')).toBe(true)
  })
  it('отклоняет мусор', () => {
    expect(isSolanaAddress('')).toBe(false)
    expect(isSolanaAddress('короткий')).toBe(false)
    expect(isSolanaAddress('0OIl'.repeat(10))).toBe(false) // запрещённые символы base58
    expect(isSolanaAddress('a'.repeat(45))).toBe(false)
  })
})
