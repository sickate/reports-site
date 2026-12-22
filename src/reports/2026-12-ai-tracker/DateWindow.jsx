import { useId, useRef } from 'react'
import { arrowDelta, datePresets, isoDay, shiftWindow, windowForPreset } from './dateWindow.js'
import { day } from './stats.js'
import './window.css'

const parts = {
  start: '开始日期',
  end: '结束日期',
  pan: '移动日期范围',
}

function Overview({ rows, position, color }) {
  const scoreMin = Math.min(...rows.map((row) => row.score))
  const scoreMax = Math.max(...rows.map((row) => row.score))
  const span = scoreMax - scoreMin

  return (
    <div className="track-window-overview" aria-hidden="true">
      {rows.map((row, i) => (
        <span
          key={i}
          style={{
            left: `${position(Date.parse(row.date))}%`,
            bottom: `${span ? 15 + ((row.score - scoreMin) / span) * 70 : 50}%`,
            backgroundColor: color(row),
          }}
        />
      ))}
    </div>
  )
}

export default function DateWindow({ min, max, start, end, rows, color, onChange }) {
  const label = useId()
  const track = useRef(null)
  const drag = useRef(null)
  const range = [start, end]
  const bounds = [min, max]
  const span = (max - min) / day
  const from = isoDay(start)
  const to = isoDay(end)
  const position = (date) => (span ? ((date - min) / (max - min)) * 100 : 50)
  const left = position(start)
  const right = position(end)
  const full = start === min && end === max

  function update([nextStart, nextEnd]) {
    if (start !== nextStart || end !== nextEnd) onChange([nextStart, nextEnd])
  }

  function beginDrag(event, part) {
    if (event.button !== 0 || drag.current || (part === 'pan' && full) || !span) return
    const width = track.current.getBoundingClientRect().width
    if (!width) return
    event.currentTarget.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { part, pointer: event.pointerId, x: event.clientX, width, range }
  }

  function moveDrag(event) {
    const active = drag.current
    if (active?.pointer !== event.pointerId) return
    const days = Math.round(((event.clientX - active.x) / active.width) * span)
    update(shiftWindow(active.part, active.range, bounds, days))
  }

  function endDrag(event) {
    if (drag.current?.pointer === event.pointerId) drag.current = null
  }

  function bindSlider(part, low, high, value, valueText) {
    const disabled = !span || (part === 'pan' && full)
    return {
      role: 'slider',
      tabIndex: disabled ? -1 : 0,
      'aria-label': parts[part],
      'aria-valuemin': low / day,
      'aria-valuemax': high / day,
      'aria-valuenow': value / day,
      'aria-valuetext': valueText,
      'aria-disabled': disabled || undefined,
      'data-testid': `tracker-window-${part}`,
      onPointerDown: (event) => beginDrag(event, part),
      onPointerMove: moveDrag,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
      onLostPointerCapture: endDrag,
      onKeyDown: (event) => {
        const delta = arrowDelta(event.key, span)
        if (delta === null || disabled) return
        event.preventDefault()
        update(shiftWindow(part, range, bounds, delta))
      },
    }
  }

  return (
    <section className="track-window" aria-labelledby={label} data-testid="tracker-date-window">
      <div className="track-window-heading">
        <div className="track-window-title">
          <strong id={label}>日期范围</strong>
          <span className="track-window-dates" data-testid="tracker-window-dates">
            <time dateTime={from}>{from}</time>
            <span aria-hidden="true">–</span>
            <time dateTime={to}>{to}</time>
          </span>
        </div>
        <div className="track-window-presets" role="group" aria-label="预设日期范围">
          {datePresets.map((preset) => {
            const next = windowForPreset(preset, min, max)
            const active = full ? preset.id === 'all' : start === next[0] && end === next[1]
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => update(next)}
                data-testid={`tracker-window-preset-${preset.id}`}
              >
                {preset.label}
              </button>
            )
          })}
        </div>
      </div>
      <div className="track-window-track" ref={track} data-testid="tracker-window-track">
        <Overview rows={rows} position={position} color={color} />
        <div className="track-window-shade track-window-shade-start" style={{ right: `${100 - left}%` }} />
        <div className="track-window-shade track-window-shade-end" style={{ left: `${right}%` }} />
        <div
          {...bindSlider('pan', min, max - (end - start), start, `${from} 至 ${to}`)}
          className="track-window-selection"
          style={{ left: `${left}%`, width: `${right - left}%` }}
        >
          <span className="track-window-grip" aria-hidden="true" data-testid="tracker-window-grip" />
        </div>
        <div
          {...bindSlider('start', min, end, start, from)}
          className="track-window-handle track-window-handle-start"
          style={{ left: `${left}%` }}
        />
        <div
          {...bindSlider('end', start, max, end, to)}
          className="track-window-handle track-window-handle-end"
          style={{ left: `${right}%` }}
        />
      </div>
      <div className="track-window-foot" aria-hidden="true">
        <span>{isoDay(min)}</span>
        <span>{isoDay(max)}</span>
      </div>
    </section>
  )
}
