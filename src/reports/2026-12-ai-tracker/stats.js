export const day = 86400000
export const protocol = (r) => [r.protocol, r.unit, r.environment].join('|')
export const unique = (values) => [...new Set(values)]
export const number = (n) => n.toLocaleString('zh-CN', { maximumSignificantDigits: 5 })

export function frontier(rows) {
  const best = []
  for (const row of [...rows]
    .filter((r) => r.date)
    .sort((a, b) => a.date.localeCompare(b.date) || b.score - a.score)) {
    if (!best.length || row.score > best.at(-1).score) best.push(row)
  }
  return best
}

export function change(steps, end, days) {
  const before = steps.filter((r) => Date.parse(r.date) <= end - days * day).at(-1)
  const after = steps.filter((r) => Date.parse(r.date) <= end).at(-1)
  if (!before || !after) return null
  const diff = after.score - before.score
  return { diff, speed: (diff * 30) / days }
}
