import { describe, expect, it } from 'vitest'
import { computeKramer, normalizedGroupScores, type NftInput } from './kramer.js'

describe('normalizedGroupScores', () => {
  it('пара групп 1 и 3: делим на trait_average, а не на 0.5', () => {
    // raw = [0.75, 0.25]; trait_average = (1*0.75 + 3*0.25)/4 = 0.375
    const [a, b] = normalizedGroupScores([1, 3])
    expect(a).toBeCloseTo(2, 6) // 0.75 / 0.375
    expect(b).toBeCloseTo(0.666667, 6) // 0.25 / 0.375
  })

  it('три группы 1/2/3 — нормализация на trait_average', () => {
    const [a, b, c] = normalizedGroupScores([1, 2, 3])
    // raw: 0.708333, 0.466667, 0.325; trait_average = (1*0.708333+2*0.466667+3*0.325)/6 = 0.436111
    expect(a).toBeCloseTo(1.624204, 5)
    expect(b).toBeCloseTo(1.070064, 5)
    expect(c).toBeCloseTo(0.745223, 5)
  })

  it('взвешенное на размер среднее нормализованных всегда равно 1', () => {
    const sizes = [1, 20, 21, 43, 1, 14]
    const scores = normalizedGroupScores(sizes)
    const total = sizes.reduce((a, b) => a + b, 0)
    const weighted = sizes.reduce((acc, n, i) => acc + n * scores[i], 0) / total
    expect(weighted).toBeCloseTo(1, 10)
  })

  it('пример из статьи (таблица 5A): 5 уникальных среди 95 серых → 15.03', () => {
    const [uniq] = normalizedGroupScores([1, 1, 1, 1, 1, 95])
    expect(uniq).toBeCloseTo(15.026178, 4)
  })

  it('пример из статьи (таблица 3A): 1 уникальный среди 50 других уникальных → 1.93', () => {
    // 50 серых + 50 групп по 1; уникальный стоит 1.93, а не 15 — уникальности вокруг много
    const scores = normalizedGroupScores([50, ...Array(50).fill(1)])
    expect(scores[1]).toBeCloseTo(1.925898, 4)
  })

  it('единственная группа — ровно 1', () => {
    expect(normalizedGroupScores([7])).toEqual([1])
  })

  it('равные группы — все ровно 1', () => {
    expect(normalizedGroupScores([5, 5, 5])).toEqual([1, 1, 1])
  })
})

describe('computeKramer', () => {
  it('один тип трейта: редкая шляпа против трёх кепок; nfts отсортированы по рангу', () => {
    const result = computeKramer([
      { id: 'b', traits: { Hat: 'Cap' } },
      { id: 'a', traits: { Hat: 'Crown' } },
      { id: 'c', traits: { Hat: 'Cap' } },
      { id: 'd', traits: { Hat: 'Cap' } },
    ])
    expect(result.nfts[0].id).toBe('a')
    expect(result.nfts[0].score).toBeCloseTo(2, 6)
    expect(result.nfts[0].rank).toBe(1)
    expect(result.nfts.slice(1).map((n) => n.rank)).toEqual([2, 2, 2])
    result.nfts.slice(1).forEach((n) => expect(n.score).toBeCloseTo(0.666667, 6))
  })

  it('отсутствующий трейт — полноценная группа со своим размером', () => {
    const result = computeKramer([
      { id: 'a', traits: { Hat: 'Crown' } },
      { id: 'b', traits: {} },
      { id: 'c', traits: {} },
      { id: 'd', traits: {} },
    ])
    expect(result.nfts[0].id).toBe('a')
    expect(result.nfts[0].score).toBeCloseTo(2, 6)
    const noneStat = result.traitStats.find((s) => s.value === null)!
    expect(noneStat).toMatchObject({ traitType: 'Hat', count: 3 })
    expect(noneStat.score).toBeCloseTo(0.666667, 6)
  })

  it('два типа: score NFT — среднее по типам; тип с одной группой даёт всем 1', () => {
    const result = computeKramer([
      { id: 'a', traits: { Hat: 'Crown', Bg: 'Red' } },
      { id: 'b', traits: { Hat: 'Cap', Bg: 'Red' } },
      { id: 'c', traits: { Hat: 'Cap', Bg: 'Red' } },
      { id: 'd', traits: { Hat: 'Cap', Bg: 'Red' } },
    ])
    const a = result.nfts.find((n) => n.id === 'a')!
    const b = result.nfts.find((n) => n.id === 'b')!
    expect(a.score).toBeCloseTo(1.5, 6) // (2 + 1) / 2
    expect(b.score).toBeCloseTo(0.833333, 6) // (0.666667 + 1) / 2
  })

  it('значения тримятся, регистр значим, пустое значение = «нет трейта»', () => {
    const result = computeKramer([
      { id: 'a', traits: { Hat: ' Crown ' } },
      { id: 'b', traits: { Hat: 'crown' } },
      { id: 'c', traits: { Hat: '  ' } },
    ])
    expect(result.traitStats).toHaveLength(3) // 'Crown', 'crown', null — по 1
    expect(result.traitStats.every((s) => s.count === 1)).toBe(true)
    const values = result.traitStats.map((s) => s.value)
    expect(values).toContain('Crown')
    expect(values).toContain('crown')
    expect(values).toContain(null)
  })

  it('коллекция без трейтов: пустая статистика, score 0, rank 1', () => {
    const result = computeKramer([
      { id: 'a', traits: {} },
      { id: 'b', traits: {} },
    ])
    expect(result.traitStats).toEqual([])
    expect(result.nfts.map((n) => n.score)).toEqual([0, 0])
    expect(result.nfts.map((n) => n.rank)).toEqual([1, 1])
  })

  it('пустой вход — пустой выход', () => {
    expect(computeKramer([])).toEqual({ nfts: [], traitStats: [] })
  })

  it('geometric: один сверхредкий трейт не утаскивает NFT в топ, как в arithmetic', () => {
    // A: уникален в «пустом» типе (1 из 8, остальные 7 — «нет трейта»), больше ничего.
    // B: умеренно редок сразу в двух типах. По arithmetic топ берёт спайк A,
    // по geometric — сбалансированный B (плотность редкости важнее одного спайка).
    const nfts: NftInput[] = [
      { id: 'A', traits: { Rare: 'Solo', X: 'Common', Y: 'Common' } },
      { id: 'B', traits: { X: 'Mid', Y: 'Mid' } },
      { id: 'B2', traits: { X: 'Mid', Y: 'Mid' } },
      ...Array.from({ length: 6 }, (_, i) => ({ id: `f${i}`, traits: { X: 'Common', Y: 'Common' } })),
    ]
    const ari = computeKramer(nfts, { aggregate: 'arithmetic' })
    const geo = computeKramer(nfts, { aggregate: 'geometric' })
    expect(ari.nfts[0].id).toBe('A') // спайк побеждает при среднем
    expect(geo.nfts[0].id).toBe('B') // при логарифме — сбалансированный
  })

  it('geometric: равные группы дают 1, как и arithmetic', () => {
    const nfts: NftInput[] = [
      { id: 'a', traits: { Bg: 'Red' } },
      { id: 'b', traits: { Bg: 'Blue' } },
    ]
    const geo = computeKramer(nfts, { aggregate: 'geometric' })
    expect(geo.nfts.every((n) => Math.abs(n.score - 1) < 1e-9)).toBe(true)
  })

  it('прототипное имя типа трейта ("constructor") не выбрасывается', () => {
    const result = computeKramer([
      { id: 'a', traits: { constructor: 'Rare' } },
      { id: 'b', traits: { constructor: 'Common' } },
    ])
    expect(result.traitStats).toHaveLength(2)
    expect(result.traitStats.every((s) => s.value !== null && s.count === 1)).toBe(true)
    const values = result.traitStats.map((s) => s.value)
    expect(values).toContain('Rare')
    expect(values).toContain('Common')
  })

  // «очки редкости» — витринная шкала v2; игрушечная коллекция как на /how
  const toyCats = (): NftInput[] => [
    { id: 'crown', traits: { Hat: 'Crown', Bg: 'Blue', Ears: 'Usual' } },
    { id: 'tufts', traits: { Hat: 'Cap', Bg: 'Gold', Ears: 'Tufts' } },
    { id: 'even', traits: { Hat: 'Cap', Bg: 'Blue', Ears: 'Long' } },
    { id: 'd', traits: { Hat: 'Cap', Bg: 'Blue', Ears: 'Usual' } },
    { id: 'e', traits: { Bg: 'Gray', Ears: 'Usual' } },
    { id: 'f', traits: { Bg: 'Gray', Ears: 'Long' } },
    { id: 'g', traits: { Bg: 'Gray', Ears: 'Usual' } },
    { id: 'h', traits: { Bg: 'Gray', Ears: 'Usual' } },
  ]

  it('points: ранги идентичны geometric', () => {
    const nfts = toyCats()
    const geo = computeKramer(nfts, { aggregate: 'geometric' })
    const pts = computeKramer(nfts, { aggregate: 'points' })
    expect(pts.nfts.map((n) => n.id)).toEqual(geo.nfts.map((n) => n.id))
    expect(pts.nfts.map((n) => n.rank)).toEqual(geo.nfts.map((n) => n.rank))
  })

  it('points: взвешенное среднее очков по коллекции = 0 («типичная карточка»)', () => {
    const pts = computeKramer(toyCats(), { aggregate: 'points' })
    const mean = pts.nfts.reduce((s, n) => s + n.score, 0) / pts.nfts.length
    expect(mean).toBeCloseTo(0, 10)
  })

  it('points: сумма очков трейтов NFT равна её итогу (витрина разложима)', () => {
    const nfts = toyCats()
    const pts = computeKramer(nfts, { aggregate: 'points' })
    const statBy = new Map(pts.traitStats.map((s) => [`${s.traitType} ${s.value ?? ''}`, s.score]))
    const types = [...new Set(pts.traitStats.map((s) => s.traitType))]
    for (const nft of nfts) {
      const sum = types.reduce(
        (s, t) => s + statBy.get(`${t} ${nft.traits[t] ?? ''}`)!,
        0
      )
      const total = pts.nfts.find((n) => n.id === nft.id)!.score
      expect(sum).toBeCloseTo(total, 10)
    }
  })

  it('points: взвешенное среднее очков внутри каждого трейта = 0', () => {
    const pts = computeKramer(toyCats(), { aggregate: 'points' })
    const types = [...new Set(pts.traitStats.map((s) => s.traitType))]
    for (const t of types) {
      const rows = pts.traitStats.filter((s) => s.traitType === t)
      const total = rows.reduce((a, r) => a + r.count, 0)
      const mean = rows.reduce((a, r) => a + r.count * r.score, 0) / total
      expect(mean).toBeCloseTo(0, 10)
    }
  })

  it('points: единственная группа в типе даёт 0 очков всем', () => {
    const pts = computeKramer(
      [
        { id: 'a', traits: { Only: 'Same', Bg: 'Red' } },
        { id: 'b', traits: { Only: 'Same', Bg: 'Blue' } },
      ],
      { aggregate: 'points' }
    )
    const only = pts.traitStats.find((s) => s.traitType === 'Only')!
    expect(only.score).toBeCloseTo(0, 12)
  })
})
