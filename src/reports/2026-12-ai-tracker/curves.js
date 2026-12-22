import { day } from './stats.js'

const utcDay = (date) => Math.floor(Date.parse(date) / day) * day

export function windowPoints(rows, start, end) {
  return rows
    .map((row) => ({ row, time: utcDay(row.date) }))
    .filter(({ row, time }) => Number.isFinite(row.score) && time >= start && time <= end)
    .sort((a, b) => a.time - b.time || a.row.score - b.row.score)
}

export function groupDailyMax(points, group) {
  const groups = new Map()
  for (const point of points) {
    const name = point.row[group]
    if (!groups.has(name)) groups.set(name, new Map())
    const dates = groups.get(name)
    const prior = dates.get(point.time)
    if (!prior || point.row.score > prior.row.score) dates.set(point.time, point)
  }
  return Array.from(groups, ([name, dates]) => ({
    name,
    points: [...dates.values()].sort((a, b) => a.time - b.time),
  })).filter((group) => group.points.length > 1)
}

export function monotonePath(points) {
  if (points.length < 2) return ''
  const slopes = points.slice(1).map(({ x, y }, i) => (y - points[i].y) / (x - points[i].x))
  const tangents = points.map((_, i) => {
    const before = slopes[i - 1]
    const after = slopes[i]
    if (before === undefined) return after
    if (after === undefined) return before
    if (before * after <= 0) return 0

    const smaller = Math.min(Math.abs(before), Math.abs(after))
    const harmonic = (2 * before * after) / (before + after)
    // This bound keeps the control points ordered between the observed endpoints.
    return Math.sign(harmonic) * Math.min(Math.abs(harmonic), 1.5 * smaller)
  })
  const commands = [`M${points[0].x} ${points[0].y}`]
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1]
    const to = points[i]
    const third = (to.x - from.x) / 3
    commands.push(
      `C${from.x + third} ${from.y + third * tangents[i - 1]} ` +
        `${to.x - third} ${to.y - third * tangents[i]} ${to.x} ${to.y}`,
    )
  }
  return commands.join(' ')
}

export function windowFrontier(steps, start, end) {
  const points = []
  let carried
  for (const row of steps) {
    const time = utcDay(row.date)
    if (time < start) carried = row
    else if (time <= end) points.push({ time, score: row.score })
  }
  if (carried && points[0]?.time !== start) points.unshift({ time: start, score: carried.score })
  return points
}

export function frontierPath(points, end, x, y) {
  if (!points.length) return ''
  const [first, ...rest] = points
  const jumps = rest.map(({ time, score }) => `H${x(time)} V${y(score)}`)
  return [`M${x(first.time)} ${y(first.score)}`, ...jumps, `H${x(end)}`].join(' ')
}

export function dateTicks(start, end, plotWidth) {
  const elapsed = (end - start) / day
  const count = Math.min(elapsed + 1, Math.max(2, Math.floor(plotWidth / 70) + 1))
  if (count === 1) return [start]
  return Array.from({ length: count }, (_, i) => start + Math.round((elapsed * i) / (count - 1)) * day)
}
