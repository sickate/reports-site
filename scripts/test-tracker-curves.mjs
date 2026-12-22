import assert from 'node:assert/strict'
import test from 'node:test'
import {
  dateTicks,
  frontierPath,
  groupDailyMax,
  monotonePath,
  windowFrontier,
  windowPoints,
} from '../src/reports/2026-12-ai-tracker/curves.js'
import { day, frontier } from '../src/reports/2026-12-ai-tracker/stats.js'

const date = (n) => `2026-12-${String(n).padStart(2, '0')}`
const time = (n) => Date.parse(date(n))
const row = (n, score, vendor = 'A', family = 'A 1') => ({ date: date(n), score, vendor, family })

test('one measured maximum per group and UTC day, while retaining all in-window points', () => {
  const lower = row(10, 3)
  const higher = row(10, 6, 'A', 'A 2')
  const higherTie = row(10, 6)
  const next = row(14, 5)
  const other = row(11, 9, 'B', 'B 1')
  const points = windowPoints(
    [row(15, 20), { score: 11 }, next, higher, row(9, 20), lower, higherTie, other],
    time(10),
    time(14),
  )
  assert.deepEqual(points.map(({ row }) => row), [lower, higher, higherTie, other, next])
  assert.deepEqual(groupDailyMax(points, 'vendor'), [{ name: 'A', points: [points[1], points[4]] }])
  assert.deepEqual(groupDailyMax(points, 'family'), [{ name: 'A 1', points: [points[2], points[4]] }])
  assert.deepEqual(groupDailyMax(windowPoints([row(10, 7), row(10, 8)], time(10), time(10)), 'vendor'), [])
})

test('cubic trend passes through each observed peak with no overshoot or slope discontinuity', () => {
  const points = [
    { x: 0, y: 1 }, { x: 1, y: 5 }, { x: 10, y: 6 },
    { x: 12, y: 6 }, { x: 15, y: 0 }, { x: 15.1, y: -4 }, { x: 17, y: 1 },
  ]
  assert.equal(monotonePath([points[0]]), '')
  const [move, ...segments] = monotonePath(points).split(/(?=[MC])/)
  assert.equal(move.trim(), 'M0 1')
  assert.equal(segments.length, points.length - 1)
  const controls = segments.map((segment) => segment.slice(1).trim().split(' ').map(Number))
  controls.forEach(([x1, y1, x2, y2, x3, y3], i) => {
    const from = points[i]
    const to = points[i + 1]
    assert.deepEqual([x3, y3], [to.x, to.y])
    assert(from.x < x1 && x1 < x2 && x2 < x3)
    const sign = Math.sign(y3 - from.y)
    assert((y1 - from.y) * sign >= -1e-10)
    assert((y2 - y1) * sign >= -1e-10)
    assert((y3 - y2) * sign >= -1e-10)
    if (!sign) assert.deepEqual([y1, y2], [from.y, from.y])
    if (i > 0) {
      const [, , prevX2, prevY2] = controls[i - 1]
      const left = (from.y - prevY2) / (from.x - prevX2)
      const right = (y1 - from.y) / (x1 - from.x)
      assert(Math.abs(left - right) < 1e-10)
    }
  })
})

test('frontier carries the previous record and jumps only at new actual records', () => {
  const records = frontier([row(9, 11), row(11, 9), row(13, 16), row(13, 18), row(14, 18), row(16, 20)])
  const x = (n) => (n - time(10)) / day
  const y = (score) => score
  const within = windowFrontier(records, time(10), time(15))
  assert.deepEqual(within, [{ time: time(10), score: 11 }, { time: time(13), score: 18 }])
  assert.equal(frontierPath(within, time(15), x, y), 'M0 11 H3 V18 H5')
  assert.equal(frontierPath(windowFrontier(records, time(13), time(15)), time(15), x, y), 'M3 18 H5')
  assert.equal(frontierPath(windowFrontier(records, time(10), time(12)), time(12), x, y), 'M0 11 H2')
  assert.equal(frontierPath(windowFrontier(records, time(2), time(8)), time(8), x, y), '')
  assert.deepEqual(windowFrontier(records, time(14), time(14)), [{ time: time(14), score: 18 }])
})

test('date ticks remain inclusive in sparse and narrow windows', () => {
  assert.deepEqual(dateTicks(time(14), time(14), 180), [time(14)])
  assert.deepEqual(dateTicks(time(13), time(14), 900), [time(13), time(14)])
  assert.deepEqual(dateTicks(time(10), time(20), 180), [time(10), time(15), time(20)])
  assert.deepEqual(dateTicks(time(10), time(20), 70), [time(10), time(20)])
})
