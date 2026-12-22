import { useState, useRef, useEffect } from 'react'
import { number } from './stats'
import {
  dateTicks,
  frontierPath,
  groupDailyMax,
  monotonePath,
  windowFrontier,
  windowPoints,
} from './curves.js'

const dateLabel = (time) => new Date(time).toISOString().slice(0, 10)
const pointKey = ({ row, time }) => JSON.stringify([time, row.score, row.model, row.settings, row.url])

export default function Chart({ rows, steps, color, onPick, showLine, showTrends, group, start, end }) {
  const el = useRef(null)
  const [width, resize] = useState(700)
  const [active, setActive] = useState(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width))
    observer.observe(el.current)
    return () => observer.disconnect()
  }, [])

  const validRange = Number.isFinite(start) && Number.isFinite(end) && start <= end
  const points = validRange ? windowPoints(rows, start, end) : []
  const frontier = validRange && showLine ? windowFrontier(steps, start, end) : []
  const trends = showTrends ? groupDailyMax(points, group) : []
  const values = [...points.map(({ row }) => row.score), ...frontier.map(({ score }) => score)]
  const low = values.length ? Math.min(...values) : 0
  const high = values.length ? Math.max(...values) : 1
  const pad = (high - low) * 0.06 || Math.max(0.01, Math.abs(low) * 0.05)
  const min = low >= 0 ? Math.max(0, low - pad) : low - pad
  const span = high + pad - min
  const left = 54
  const plotWidth = Math.max(1, width - left - 36)
  const x = (time) => left + (start === end ? 0.5 : (time - start) / (end - start)) * plotWidth
  const y = (score) => 254 - ((score - min) / span) * 224
  const ticks = validRange ? dateTicks(start, end, plotWidth) : []
  const line = frontierPath(frontier, end, x, y)
  const occurrences = new Map()
  const markers = points.map((point) => {
    const base = pointKey(point)
    const occurrence = (occurrences.get(base) || 0) + 1
    occurrences.set(base, occurrence)
    return { ...point, key: `${base}:${occurrence}` }
  })
  const hovered = markers.find((point) => point.key === active?.key)
  const overlapping = ({ time, row }) =>
    markers.filter((point) => point.time === time && point.row.score === row.score)
  const atSamePosition = hovered ? overlapping(hovered) : []

  const pick = (point) => {
    setActive({ key: point.key, pinned: true })
    onPick(point.row)
  }
  const clickPoint = (point) => {
    const samePosition = overlapping(point)
    const selected = active?.pinned ? samePosition.findIndex(({ key }) => key === active.key) : -1
    pick(selected < 0 ? point : samePosition[(selected + 1) % samePosition.length])
  }
  const useMarkerKey = (event, point) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      pick(point)
    } else if (event.key === 'Escape') {
      setActive(null)
    } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault()
      const nodes = event.currentTarget.closest('svg').querySelectorAll('[data-tracker-point]')
      const index = markers.indexOf(point)
      if (event.key === 'Home') nodes[0]?.focus()
      else if (event.key === 'End') nodes[nodes.length - 1]?.focus()
      else nodes[index + (event.key === 'ArrowLeft' ? -1 : 1)]?.focus()
    }
  }

  return (
    <div
      ref={el}
      className="track-plot"
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse') setActive(null)
      }}
    >
      {validRange && (
        <svg width="100%" height="300" role="group" aria-label="历史成绩散点、分组趋势与前沿纪录">
          {!!values.length &&
            [0, 1, 2, 3, 4].map((i) => (
              <g key={i} aria-hidden="true">
                <line
                  x1={left}
                  x2={left + plotWidth}
                  y1={254 - i * 56}
                  y2={254 - i * 56}
                  stroke="#29394f"
                  strokeDasharray="3 4"
                />
                <text x={left - 5} y={258 - i * 56} textAnchor="end">
                  {number(min + (span * i) / 4)}
                </text>
              </g>
            ))}
          {ticks.map((time) => (
            <text data-date-tick key={time} x={x(time)} y="282" textAnchor="middle">
              {dateLabel(time)}
            </text>
          ))}
          {trends.map(({ name, points }) => (
            <path
              key={name}
              data-series="trend"
              data-group={name}
              d={monotonePath(points.map(({ row, time }) => ({ x: x(time), y: y(row.score) })))}
              fill="none"
              stroke={color(points[0].row)}
              strokeWidth="1.6"
              strokeOpacity={trends.length > 6 ? 0.85 : 1}
              pointerEvents="none"
            />
          ))}
          {line && (
            <path
              data-series="frontier"
              d={line}
              fill="none"
              stroke="#f8d281"
              strokeWidth="2.4"
              strokeLinecap="round"
              pointerEvents="none"
            />
          )}
          {markers.map((point, index) => {
            const { row, time, key } = point
            return (
              <circle
                key={key}
                data-tracker-point
                data-group={row[group]}
                cx={x(time)}
                cy={y(row.score)}
                r={hovered === point ? 7 : 4.7}
                fill={color(row)}
                stroke={hovered === point ? '#e4ebf6' : '#0c1729'}
                strokeWidth="1.2"
                role="button"
                tabIndex={(hovered ? hovered === point : index === 0) ? 0 : -1}
                aria-label={`${row.model} · ${number(row.score)} ${row.unit} · ${row.date} · ${new URL(row.url).host}`}
                onPointerEnter={(event) => {
                  if (event.pointerType === 'mouse') setActive({ key })
                }}
                onFocus={() => setActive({ key })}
                onBlur={() =>
                  setActive((current) => (current?.key === key && !current.pinned ? null : current))
                }
                onClick={() => clickPoint(point)}
                onKeyDown={(event) => useMarkerKey(event, point)}
              />
            )
          })}
        </svg>
      )}
      {hovered && (
        <div
          className="track-tip"
          role="tooltip"
          style={{
            left: Math.max(0, Math.min(width - 224, x(hovered.time) - 106)),
            top: y(hovered.row.score) > 135 ? 12 : 162,
          }}
        >
          <b>
            {hovered.row.model} · {number(hovered.row.score)} {hovered.row.unit}
          </b>
          <br />
          {hovered.row.date} · {hovered.row.settings || '设置未披露'}
          <br />
          {new URL(hovered.row.url).host} ↗ 点击查看
          {atSamePosition.length > 1 && (
            <>
              <br />
              {atSamePosition.indexOf(hovered) + 1} / {atSamePosition.length} 条重合 · 再次点击切换
            </>
          )}
        </div>
      )}
      {!points.length && <p>所选日期范围内暂无实测记录。</p>}
    </div>
  )
}
