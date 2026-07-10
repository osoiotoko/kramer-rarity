// Турнир по методу Крамера: в паре групп размеров N и M группа N получает
// M/(N+M) очков; сырой балл группы — среднее по всем её матчам.
// Нормализация (как в статье): делим сырой балл на trait_average — средний
// балл, который получает СЛУЧАЙНЫЙ экземпляр этого типа (взвешенно на размер
// группы). Тогда средняя редкость типа на один NFT равна 1, а более редкая
// уникальность ценится выше менее редкой (1 из 100 среди серости стоит дороже,
// чем 1 из 100 среди других уникальных).
export function normalizedGroupScores(sizes: number[]): number[] {
  if (sizes.length === 1) return [1]
  const raw = sizes.map((n, i) => {
    let sum = 0
    for (let j = 0; j < sizes.length; j++) {
      if (j === i) continue
      sum += sizes[j] / (n + sizes[j])
    }
    return sum / (sizes.length - 1)
  })
  const total = sizes.reduce((a, b) => a + b, 0)
  const traitAverage = sizes.reduce((acc, n, i) => acc + n * raw[i], 0) / total
  return raw.map((s) => s / traitAverage)
}

export interface NftInput {
  id: string
  traits: Record<string, string>
}

export interface NftScore {
  id: string
  score: number
  rank: number
}

export interface TraitGroupStat {
  traitType: string
  value: string | null // null — группа «нет трейта»
  count: number
  score: number
}

export interface KramerResult {
  nfts: NftScore[]
  traitStats: TraitGroupStat[]
}

// Как сворачивать нормированные баллы трейтов в итог NFT:
// - 'arithmetic' — среднее (канон статьи 2021): один сверхредкий трейт может
//   единолично утащить NFT в топ (нормированный балл неограничен ≈ N/2·размер).
// - 'geometric' — среднее логарифмов (Kramer v2): ограничивает вклад каждого
//   трейта, требует ПЛОТНОСТИ редкости по всей карточке, а не одного спайка.
// - 'points' — «очки редкости», витринная шкала v2 (ранги ИДЕНТИЧНЫ geometric):
//   очки трейта = ln(балл) − средний ln по трейту (взвешенно на размер стопки);
//   очки NFT = сумма очков её трейтов. Свойства: взвешенное среднее очков по
//   коллекции = 0 («типичная карточка»), плюс = реже типичного, минус — обычнее;
//   в traitStats лежат очки трейтов, и их сумма по NFT равна её итогу — витрина
//   разложима по трейтам. См. docs/METHOD.md.
export type Aggregate = 'arithmetic' | 'geometric' | 'points'

export interface KramerOptions {
  aggregate?: Aggregate
}

export function computeKramer(nfts: NftInput[], opts: KramerOptions = {}): KramerResult {
  const aggregate = opts.aggregate ?? 'arithmetic'
  // Чистка: трим типа и значения, пустые выбрасываем (= «нет трейта»),
  // при коллизии типов после трима берём первое значение.
  const cleaned = nfts.map((nft) => {
    const traits: Record<string, string> = {}
    for (const [rawType, rawValue] of Object.entries(nft.traits)) {
      const type = rawType.trim()
      const value = rawValue.trim()
      if (type === '' || value === '' || Object.hasOwn(traits, type)) continue
      traits[type] = value
    }
    return { id: nft.id, traits }
  })

  const traitTypes = [...new Set(cleaned.flatMap((n) => Object.keys(n.traits)))]

  // Группировка: каждый NFT попадает в группу по каждому типу коллекции;
  // отсутствие значения — группа null.
  const groupCounts = new Map<string, Map<string | null, number>>(
    traitTypes.map((t) => [t, new Map()])
  )
  for (const nft of cleaned) {
    for (const type of traitTypes) {
      const value = nft.traits[type] ?? null
      const counts = groupCounts.get(type)!
      counts.set(value, (counts.get(value) ?? 0) + 1)
    }
  }

  const groupScores = new Map<string, Map<string | null, number>>()
  const traitStats: TraitGroupStat[] = []
  for (const type of traitTypes) {
    const counts = groupCounts.get(type)!
    const values = [...counts.keys()]
    let scores = normalizedGroupScores(values.map((v) => counts.get(v)!))
    if (aggregate === 'points') {
      // очки трейта: центрируем логарифмы на взвешенном среднем трейта —
      // ноль у каждого трейта означает «типичный уровень этого трейта».
      const total = values.reduce((acc, v) => acc + counts.get(v)!, 0)
      const meanLog =
        values.reduce((acc, v, i) => acc + counts.get(v)! * Math.log(scores[i]), 0) / total
      scores = scores.map((s) => Math.log(s) - meanLog)
    }
    const byValue = new Map<string | null, number>()
    values.forEach((value, i) => {
      byValue.set(value, scores[i])
      traitStats.push({ traitType: type, value, count: counts.get(value)!, score: scores[i] })
    })
    groupScores.set(type, byValue)
  }

  const scored: NftScore[] = cleaned.map((nft) => {
    if (traitTypes.length === 0) return { id: nft.id, score: 0, rank: 0 }
    const traitScores = traitTypes.map((t) => groupScores.get(t)!.get(nft.traits[t] ?? null)!)
    let score: number
    if (aggregate === 'geometric') {
      // среднее логарифмов, обратно возведённое в exp — «геометрическая
      // редкость» на той же шкале, что и нормированные баллы; ранжирование то
      // же, что и по сумме логарифмов, но число читаемее.
      const meanLog = traitScores.reduce((s, v) => s + Math.log(v), 0) / traitScores.length
      score = Math.exp(meanLog)
    } else if (aggregate === 'points') {
      // сумма очков по трейтам; ранжирование совпадает с geometric
      // (по-трейтные сдвиги — константы, одинаковые для всех NFT)
      score = traitScores.reduce((s, v) => s + v, 0)
    } else {
      score = traitScores.reduce((s, v) => s + v, 0) / traitScores.length
    }
    return { id: nft.id, score, rank: 0 }
  })

  // Ранги: сортировка по убыванию score; равные score — одинаковый ранг.
  scored.sort((a, b) => b.score - a.score)
  let prevScore = NaN
  let prevRank = 0
  scored.forEach((nft, i) => {
    if (nft.score === prevScore) {
      nft.rank = prevRank
    } else {
      nft.rank = i + 1
      prevRank = i + 1
      prevScore = nft.score
    }
  })

  return { nfts: scored, traitStats }
}
