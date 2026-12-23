import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  domains,
  frontier,
  frontierGain,
  horizon,
  insights,
  ladder,
  relay,
  TH2,
  usChinaGap,
  V11,
} from '../src/reports/2026-12-ai-tracker/insights.js'

const US = 'United States of America'
const row = (release, score, extra = {}) => ({ release, score, model: `m-${release}-${score}`, ...extra })

test('frontier is a running max by release date and respects asOf', () => {
  const rows = [row('2025-01-01', 10), row('2025-02-01', 8), row('2025-03-01', 12), row('2025-04-01', 20), row(null, 99)]
  assert.deepEqual(
    frontier(rows, '2025-12-31').map((s) => s.score),
    [10, 12, 20],
  )
  assert.deepEqual(
    frontier(rows, '2025-03-15').map((s) => s.score),
    [10, 12],
  )
  // Same-day ties keep only the best.
  assert.deepEqual(
    frontier([row('2025-01-01', 3), row('2025-01-01', 5)], '2025-12-31').map((s) => s.score),
    [5],
  )
})

test('US–China gap: lag is measured from the first date the US frontier reached the China score', () => {
  const eci = [
    row('2025-01-01', 100, { country: US }),
    row('2025-04-01', 110, { country: `${US},France` }),
    row('2025-07-01', 120, { country: US }),
    row('2025-05-01', 105, { country: 'China' }),
    row('2025-10-01', 118, { country: 'China' }),
    row('2025-11-01', 999, { country: 'France' }),
  ]
  const { points, summary } = usChinaGap(eci, '2025-12-31')
  assert.deepEqual(
    points.map((p) => [p.score, p.usDate, p.lagDays]),
    [
      [105, '2025-04-01', 30],
      [118, '2025-07-01', 92],
    ],
  )
  assert.equal(summary.latestLagMonths, 3)
  assert.equal(summary.medianLagMonths, 2) // median(30, 92) = 61 d
  assert.equal(summary.gap, 2)
  // Before the second China point exists the latest is the first.
  assert.equal(usChinaGap(eci, '2025-06-01').summary.score, 105)
})

test('frontier gain compares now with the record standing a year earlier', () => {
  const eci = [row('2024-06-01', 100, { country: US }), row('2025-03-01', 130, { country: US })]
  const g = frontierGain(eci, '2025-06-01')
  assert.equal(g.gain, 30)
  assert.equal(g.before.score, 100)
  assert.equal(frontierGain(eci, '2024-12-01').gain, null)
})

test('horizon fits a clean doubling and falls back to v1.1 when TH2 is thin', () => {
  // 1 doubling every 4 months exactly → slope 1/(4*30.4375) per day.
  const base = Date.parse('2025-01-01')
  const th2 = [0, 1, 2, 3, 4].map((k) => ({
    protocol: TH2,
    release: new Date(base + k * 4 * 30.4375 * 86400000).toISOString().slice(0, 10),
    score: 60 * 2 ** k,
    confidence_low: 30 * 2 ** k,
    confidence_high: 120 * 2 ** k,
  }))
  const h = horizon(th2, '2026-12-31')
  assert.equal(h.fallback, false)
  assert.ok(Math.abs(h.doublingMonths - 4) <= 0.1, `doubling ${h.doublingMonths}`)
  assert.equal(h.latest.hours, 16)
  assert.equal(h.latest.high, 32)
  const v11 = [
    { protocol: V11, release: '2023-06-01', score: 1 },
    { protocol: V11, release: '2024-02-01', score: 10 },
    { protocol: V11, release: '2024-08-01', score: 40 },
    { protocol: V11, release: '2025-02-01', score: 160 },
  ]
  const f = horizon([...th2.slice(0, 2), ...v11], '2026-12-31')
  assert.equal(f.fallback, true)
  assert.equal(f.protocol, V11)
  assert.equal(f.points, 3) // 2023 point excluded by the 2024-01-01 window
})

test('ladder picks the hardest benchmark the frontier has passed and the next rung', () => {
  const meta = [
    { protocol: 'B', edi: 140 },
    { protocol: 'A', edi: 120 },
    { protocol: 'C', edi: 160 },
    { protocol: 'X', edi: null },
  ]
  const solved = ['A', 'B', 'C'].map((protocol) => ({ protocol, release: '2025-01-01', score: 80 }))
  const l = ladder(meta, 150, solved, '2025-12-31')
  assert.deepEqual(
    l.rungs.map((r) => r.protocol),
    ['A', 'B', 'C'],
  )
  assert.equal(l.passed.protocol, 'B')
  assert.equal(l.next.protocol, 'C')
  assert.deepEqual(l.uncalibrated, ['X'])
  assert.equal(ladder(meta, 100, solved, '2025-12-31').passed, null)
  assert.equal(ladder(meta, 200, solved, '2025-12-31').next, null)
})

test('relay records threshold crossings and the 50→90 interval per chain', () => {
  const meta = [
    { protocol: 'Old', chain: 'k', chain_order: 0, score_ceiling: 97, status: 'historical' },
    { protocol: 'New', chain: 'k', chain_order: 1, score_ceiling: 60, status: 'active' },
  ]
  const rows = [
    { protocol: 'Old', release: '2024-01-01', score: 40 },
    { protocol: 'Old', release: '2024-03-01', score: 55 },
    { protocol: 'Old', release: '2024-09-01', score: 85 },
    { protocol: 'Old', release: '2025-03-01', score: 92 },
    { protocol: 'New', release: '2025-03-01', score: 20 },
  ]
  const [old, fresh] = relay(rows, meta, '2025-12-31').k
  assert.deepEqual(old.cross, { 50: '2024-03-01', 80: '2024-09-01', 90: '2025-03-01' })
  assert.equal(old.months50to90, 12)
  assert.equal(old.nearCeiling, true)
  assert.equal(fresh.ceilingBelow90, true)
  assert.equal(fresh.months50to90, null)
  assert.equal(relay(rows, meta, '2024-12-31').k[0].cross[90], null)
})

test('domains summarise science and sim-vs-real robotics', () => {
  const d = domains(
    {
      eci: { rows: [row('2025-01-01', 150, { country: US })] },
      erdos: { rows: [{ protocol: '68 problems · $300 and 72 h per problem', score: 9, release: '2025-01-01' }] },
      physics: { rows: [{ protocol: 'v0.1 · BenchFlow audited Pass@1', score: 30, release: '2025-01-01' }] },
      libero: { rows: [{ protocol: 'LIBERO original · 4-suite success rate', score: 98, release: '2025-01-01' }] },
      table30: {
        rows: [{ protocol: 'Table30 V2 · partial coverage · success rate', score: 40, published: '2025-02-01' }],
      },
    },
    '2025-12-31',
  )
  assert.equal(d.science.erdos.score, 9)
  assert.equal(d.science.erdosTotal, 68) // parsed from the protocol string, not hard-coded
  assert.equal(d.robotics.sim.score, 98)
  assert.equal(d.robotics.real.score, 40)
})

test('real snapshot produces sane findings', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/ai-tracker.json', import.meta.url)))
  const i = insights(data, data.updated.slice(0, 10))
  assert.ok(i.gain.now.score > 100 && i.gain.now.score < 300, `US ECI ${i.gain.now.score}`)
  assert.ok(i.gain.gain > 0 && i.gain.gain < 60, `gain ${i.gain.gain}`)
  const g = i.gap.summary
  assert.ok(g.gap > 0 && g.gap < 50, `gap ${g.gap}`)
  assert.ok(g.medianLagMonths > 0 && g.medianLagMonths < 36, `lag ${g.medianLagMonths}`)
  assert.ok(i.horizon.latest.hours > 1 && i.horizon.latest.hours < 1000)
  assert.ok(i.horizon.doublingMonths > 1 && i.horizon.doublingMonths < 24)
  assert.ok(i.ladder.rungs.length >= 5 && i.ladder.passed)
  for (const chain of ['knowledge', 'math', 'abstract_reasoning', 'computer_use', 'coding']) assert.ok(i.relay[chain]?.length)
  assert.ok(i.domains.robotics.sim.score > i.domains.robotics.real.score)
})

test('ladder: ECI above EDI only counts as passed once the best observed score reaches 50%', () => {
  const meta = [
    { protocol: 'Easy', edi: 120 },
    { protocol: 'Hard', edi: 140 },
    { protocol: 'Next', edi: 160 },
  ]
  const rows = [
    { protocol: 'Easy', release: '2025-01-01', score: 72 },
    { protocol: 'Hard', release: '2025-01-01', score: 31 },
    { protocol: 'Hard', release: '2026-01-01', score: 64 }, // after asOf: ignored
  ]
  const l = ladder(meta, 150, rows, '2025-12-31')
  assert.equal(l.passedCount, 1)
  assert.equal(l.passed.protocol, 'Easy')
  assert.deepEqual(
    l.predicted.map((r) => [r.protocol, r.best]),
    [['Hard', 31]],
  )
  assert.equal(l.next.protocol, 'Next')
  assert.deepEqual(
    l.rungs.map((r) => r.state),
    ['passed', 'predicted', 'ahead'],
  )
  // Once a model scores ≥ 50% the rung counts as passed.
  assert.equal(ladder(meta, 150, rows, '2026-06-01').passed.protocol, 'Hard')
})

test('ladder has no frontier (so the card is hidden) before any ECI data', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/ai-tracker.json', import.meta.url)))
  const early = insights(data, '1990-01-01')
  assert.equal(early.ladder.frontier, null)
  assert.equal(early.ladder.passed, null)
  assert.equal(early.ladder.passedCount, 0)
  assert.deepEqual(early.ladder.predicted, [])
})

test('real snapshot: no rung below 50% observed is reported as passed', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/ai-tracker.json', import.meta.url)))
  const asOf = data.updated.slice(0, 10)
  const i = insights(data, asOf)
  const chains = Object.values(i.relay).flat()
  const crossed = Object.fromEntries(chains.map((c) => [c.protocol, c.cross[50]]))
  for (const r of i.ladder.rungs.filter((r) => r.state === 'passed')) assert.ok(crossed[r.protocol], `${r.protocol} counted passed but relay has no 50% crossing`)
  for (const r of i.ladder.predicted) assert.equal(crossed[r.protocol], null, r.protocol)
})
