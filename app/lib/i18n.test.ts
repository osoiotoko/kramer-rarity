import { describe, expect, it } from 'vitest'
import { getDict, LANGS } from './i18n'

describe('i18n', () => {
  it('обе локали имеют одинаковый набор непустых ключей', () => {
    const [ru, en] = LANGS.map((l) => getDict(l))
    expect(Object.keys(en).sort()).toEqual(Object.keys(ru).sort())
    for (const d of [ru, en]) {
      for (const [k, v] of Object.entries(d)) {
        expect(v, k).toBeTruthy()
      }
    }
  })
})
