import { useEffect, useRef, useState } from 'react'

// Shared bits for the insight charts: measured width (so text stays at its real size on a
// phone), a time scale, year ticks, step paths and greedy label placement.
export const INK = { primary: '#e4ebf6', secondary: '#a0b2ca', grid: '#22324a', axis: '#3a4d68' }
export const REGION = { US: '#33aec4', CN: '#cb8f3a' } // milestones hues, lightness stepped into the dark band
export const RAMP = ['#1d5fa8', '#3a86d8', '#6aabf1', '#b6d5f8'] // single-hue ordinal: dim = older

export function useWidth(initial = 720) {
  const ref = useRef(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    if (!ref.current) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, Math.floor(entry.contentRect.width))))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

export const ms = (iso) => Date.parse(iso.slice(0, 10))
export const iso = (time) => new Date(time).toISOString().slice(0, 10)

export function scale(d0, d1, r0, r1) {
  const f = (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0)
  f.invert = (p) => d0 + ((p - r0) / (r1 - r0 || 1)) * (d1 - d0)
  return f
}

/** January ticks (plus July when there is room). */
export function yearTicks(start, end, plotWidth) {
  const out = []
  const half = plotWidth / ((end - start) / (365 * 86400000)) > 140
  for (let y = new Date(start).getUTCFullYear(); y <= new Date(end).getUTCFullYear(); y++)
    for (const m of half ? [0, 6] : [0]) {
      const t = Date.UTC(y, m, 1)
      if (t >= start && t <= end) out.push({ t, label: m ? `${y}.7` : `${y}` })
    }
  return out
}

/** Step path for a running-max series, carrying the record forward to `end`. */
export function stepPath(steps, start, end, x, y) {
  const before = steps.filter((s) => ms(s.date) <= start).at(-1)
  const inside = steps.filter((s) => ms(s.date) > start && ms(s.date) <= end)
  const pts = [...(before ? [{ t: start, v: before.score }] : []), ...inside.map((s) => ({ t: ms(s.date), v: s.score }))]
  if (!pts.length) return ''
  let d = `M${x(pts[0].t).toFixed(1)} ${y(pts[0].v).toFixed(1)}`
  for (let i = 1; i < pts.length; i++) d += `H${x(pts[i].t).toFixed(1)}V${y(pts[i].v).toFixed(1)}`
  return d + `H${x(end).toFixed(1)}`
}

/**
 * Place labels near their anchor y without overlap. Items are visited by priority; an item
 * is nudged up to `maxNudge` px to fit, otherwise dropped (it stays in the tooltip and table).
 */
export function placeLabels(items, gap = 13, maxNudge = 7, lo = -Infinity, hi = Infinity) {
  const placed = []
  for (const item of [...items].sort((a, b) => (b.priority || 0) - (a.priority || 0))) {
    const tries = [0]
    for (let d = 1; d <= maxNudge; d++) tries.push(-d, d)
    const pos = tries
      .map((d) => item.y + d)
      .find((p) => p >= lo && p <= hi && placed.every((q) => Math.abs(q.ly - p) >= gap))
    if (pos !== undefined) placed.push({ ...item, ly: pos })
  }
  return placed
}

export const fmt = (n, digits = 1) =>
  n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('zh-CN', { maximumFractionDigits: digits, minimumFractionDigits: 0 })

export const SHORT = {
  'GPQA Diamond': 'GPQA',
  "Humanity's Last Exam": 'HLE',
  'OTIS Mock AIME': 'AIME (OTIS)',
  'FrontierMath Tiers 1–3 (2025)': 'FM T1–3 (2025)',
  'FrontierMath Tiers 1–3 v2': 'FM T1–3 v2',
  'FrontierMath Tier 4 v2': 'FM T4 v2',
  'Remote Labor Index': 'RLI',
  'SWE-bench Verified': 'SWE-bench V',
  'Terminal-Bench 2.0': 'TB 2.0',
}
export const short = (p) => SHORT[p] || p

/** Tooltip box positioned inside the chart's wrapper, flipped near the right edge. */
export function Tip({ x, y, width, children }) {
  const w = Math.min(230, width - 8)
  const want = x + 14 + w <= width ? x + 14 : x - w - 14
  const left = Math.max(4, Math.min(want, width - w - 4))
  return (
    <div className="track-tip insight-tip" style={{ left, top: Math.max(0, y), width: w }}>
      {children}
    </div>
  )
}

export function LineKey({ color, dashed }) {
  return (
    <svg width="18" height="8" aria-hidden="true" style={{ marginRight: 6, verticalAlign: 'middle' }}>
      <line x1="1" y1="4" x2="17" y2="4" stroke={color} strokeWidth="2" strokeDasharray={dashed ? '4 3' : undefined} strokeLinecap="round" />
    </svg>
  )
}
