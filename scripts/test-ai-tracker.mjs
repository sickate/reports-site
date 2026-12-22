import assert from 'node:assert/strict'
import { frontier, change, day, protocol } from '../src/reports/2026-12-ai-tracker/stats.js'
const end = Date.parse('2026-12-22')
const row = (n, score) => ({ date: new Date(end - day * n).toISOString().slice(0, 10), score })
const steps = frontier([row(22, 4), row(90, 1), row(90, 2), row(86, 1), { score: 10 }])
assert.deepEqual(steps, [row(90, 2), row(22, 4)])
assert.deepEqual(change(steps, end, 90), { diff: 2, speed: 2 / 3 })
assert.equal(change(steps, end, 180), null)
assert.notEqual(protocol({ environment: 'sim' }), protocol({ environment: 'real' }))
