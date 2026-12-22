import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { arrowDelta, datePresets, shiftWindow, windowForPreset } from '../src/reports/2026-12-ai-tracker/dateWindow.js'
import { day } from '../src/reports/2026-12-ai-tracker/stats.js'

const utc = (date) => Date.parse(date)
const min = utc('2023-01-01')
const max = utc('2024-02-29')
const bounds = [min, max]
const preset = (id, ...limits) => windowForPreset(datePresets.find((item) => item.id === id), ...limits)

const start = utc('2023-10-01')
const end = utc('2023-11-01')
const range = [start, end]

describe('tracker date navigator', () => {
  it('uses inclusive UTC calendar days for quick ranges and respects data bounds', () => {
    for (const days of [30, 90, 180]) {
      assert.deepEqual(preset(`${days}d`, min, max), [max - (days - 1) * day, max])
    }
    assert.deepEqual(preset('all', min, max), bounds)
    assert.deepEqual(preset('180d', start, end), range)
    assert.deepEqual(preset('30d', max, max), [max, max])
  })

  it('handles a calendar year across leap day', () => {
    assert.deepEqual(preset('1y', min, max), [utc('2023-03-01'), max])
    assert.deepEqual(preset('1y', min, utc('2025-02-28')), [utc('2024-02-29'), utc('2025-02-28')])
  })

  it('allows independent endpoints to meet without crossing', () => {
    assert.deepEqual(shiftWindow('start', range, bounds, 100), [end, end])
    assert.deepEqual(shiftWindow('end', range, bounds, -100), [start, start])
    assert.deepEqual(shiftWindow('start', range, bounds, -1000), [min, end])
    assert.deepEqual(shiftWindow('end', range, bounds, 1000), [start, max])
    assert.deepEqual(shiftWindow('start', [start, start], bounds, -1), [start - day, start])
    assert.deepEqual(shiftWindow('end', [start, start], bounds, 1), [start, start + day])
  })

  it('pans sparse and single-day ranges while preserving their duration', () => {
    assert.deepEqual(shiftWindow('pan', range, bounds, 5), [start + 5 * day, end + 5 * day])
    assert.deepEqual(shiftWindow('pan', range, bounds, 1000), [max - (end - start), max])
    assert.deepEqual(shiftWindow('pan', range, bounds, -1000), [min, min + (end - start)])
    assert.deepEqual(shiftWindow('pan', [start, start], bounds, 1), [start + day, start + day])
    assert.deepEqual(shiftWindow('pan', bounds, bounds, 1), bounds)
  })

  it('supports day, page, and boundary keyboard steps', () => {
    assert.equal(arrowDelta('ArrowLeft', 420), -1)
    assert.equal(arrowDelta('ArrowUp', 420), 1)
    assert.equal(arrowDelta('PageDown', 420), -42)
    assert.equal(arrowDelta('PageUp', 1), 1)
    assert.equal(arrowDelta('Home', 420), -420)
    assert.equal(arrowDelta('End', 420), 420)
    assert.equal(arrowDelta('Tab', 420), null)
  })
})
