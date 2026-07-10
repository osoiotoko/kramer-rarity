// «Очки редкости»: 0 — типичная карточка коллекции, плюс — реже типичной,
// минус — обычнее. Знак показываем всегда; почти-ноль сворачиваем в «≈0»,
// чтобы «-0.0» не пугал.
export function fmtPoints(x: number, digits = 1): string {
  const r = x.toFixed(digits)
  if (Number(r) === 0) return '≈0'
  return x > 0 ? `+${r}` : r
}
