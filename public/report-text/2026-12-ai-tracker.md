# AI 能力追踪

Report: https://reports.instap.net/reports/2026-12-ai-tracker
Date: 2026-12-22
Coverage: rendered-initial-view-and-existing-data

对比综合能力、科学研究与机器人九项基准的历史实测成绩，查看前沿纪录和原始来源。



INSTAP RESEARCH　 /　 BENCHMARKSAI 能力追踪

01　综合
Artificial Analysis Intelligence IndexEpoch Capabilities IndexMETR Time Horizon
02　科研
FrontierMath ErdősFrontierPhysicsVals RSI Index
03　机器人
BEHAVIOR-1KRoboChallenge Table30 V2LIBERO / Plus
正在读取历史成绩…

数据与口径
快捷范围以当前协议在所选时间轴上的最新数据日为终点。平滑线只辅助观察，按组连接窗口内相邻日期的最高实测值，不参与统计。金色阶梯沿用窗口前已创下的纪录，横线表示纪录保持。变化为窗口结束日与 90 或 180 天前的纪录之差，速度按每 30 日折算，百分比以百分点计。缺少基线显示 —。模型发布时间轴会把后续评测归到模型发布日。
未知日期不参与相应时间轴。不同设置可能影响成绩，请结合明细解读。历史缺口会影响纪录和速度，未观测到新纪录不代表能力停滞。Epoch AI 与 METR 数据按 CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/) 整理、筛选与换算。

## Existing authored data: src/reports/2026-12-ai-tracker/stats.js

```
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

```


## Existing authored data: src/reports/2026-12-ai-tracker/curves.js

```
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

```


## Existing authored data: src/reports/2026-12-ai-tracker/dateWindow.js

```
import { day } from './stats.js'

export const datePresets = [
  { id: '30d', label: '近30日', days: 30 },
  { id: '90d', label: '90日', days: 90 },
  { id: '180d', label: '180日', days: 180 },
  { id: '1y', label: '1年' },
  { id: 'all', label: '全部' },
]

export const isoDay = (value) => new Date(value).toISOString().slice(0, 10)

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function windowForPreset(preset, min, max) {
  if (preset.id === 'all') return [min, max]
  if (preset.days) return [Math.max(min, max - (preset.days - 1) * day), max]

  const end = new Date(max)
  const previousYear = end.getUTCFullYear() - 1
  const month = end.getUTCMonth()
  const monthEnd = new Date(Date.UTC(previousYear, month + 1, 0)).getUTCDate()
  const anniversary = Date.UTC(previousYear, month, Math.min(end.getUTCDate(), monthEnd))
  return [Math.max(min, anniversary + day), max]
}

export function shiftWindow(part, [start, end], [min, max], days) {
  const delta = days * day
  if (part === 'start') return [clamp(start + delta, min, end), end]
  if (part === 'end') return [start, clamp(end + delta, start, max)]

  const newStart = clamp(start + delta, min, max - (end - start))
  return [newStart, newStart + (end - start)]
}

export function arrowDelta(key, span) {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      return -1
    case 'ArrowRight':
    case 'ArrowUp':
      return 1
    case 'PageDown':
      return -Math.max(1, Math.round(span / 10))
    case 'PageUp':
      return Math.max(1, Math.round(span / 10))
    case 'Home':
      return -span
    case 'End':
      return span
    default:
      return null
  }
}

```


## Existing authored data: src/reports/2026-12-ai-tracker/brands.js

```
// See docs/ai-tracker-colors.md for the source colors and chart adaptations.
const colors = new Map(
  [
    ['#FFFFFF', 'openai', 'gpt'],
    ['#D6E4EC', 'o-series'],
    ['#D97757', 'anthropic', 'claude'],
    ['#9294FF', 'google', 'google deepmind', 'google deepmind,google', 'gemini', 'gemini robotics'],
    ['#A8B1BE', 'xai', 'grok', 'spacexai', 'spacex super intelligence'],
    ['#5A79FE', 'deepseek', 'deepseek,peking university'],
    ['#AE86F5', 'alibaba', 'alibaba cloud', 'alibaba qwen', 'qwen', 'qwen-robotmanip'],
    ['#00F6FF', 'moonshot', 'moonshot ai', 'kimi'],
    ['#DFE2E7', 'z.ai', 'z.ai (zhipu ai)', 'zhipu ai', 'glm'],
    ['#128AFF', 'meta', 'meta ai', 'llama'],
    ['#78B1FA', 'muse'],
    ['#F7668C', 'minimax'],
    ['#FEAE01', 'mistral', 'mistral ai', 'mistral ai,nvidia'],
    ['#76B900', 'nvidia', 'nvidia research', 'nemotron', 'gr00t', 'cosmos policy'],
    ['#37A1CD', 'agibot', 'go'],
    ['#C9D2D1', 'physical intelligence', 'π0'],
    ['#ABBDB6', 'π0.5'],
    ['#FF6900', 'xiaomi', 'xiaomi robotics', 'mimo'],
  ].flatMap(([color, ...aliases]) => aliases.map((alias) => [alias, color])),
)

export function brandColor(row, group) {
  const label = (row[group] ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ')
  const color = colors.get(label)
  if (color) return color

  // Hash the displayed group so adding, filtering, or reordering rows preserves its color.
  let hash = 2166136261
  for (const character of label) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619)
  }
  return `hsl(${(hash >>> 0) % 360} 65% 72%)`
}

```


## Existing data files

- https://reports.instap.net/data/ai-tracker.json
