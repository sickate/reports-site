import { useState, useRef, useEffect } from 'react'
import { number, day } from './stats'

export default function Chart({ rows, steps, color, onPick, showLine }) {
  const el = useRef()
  const [width, resize] = useState(700)
  const [hover, setHover] = useState(null)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width))
    observer.observe(el.current)
    return () => observer.disconnect()
  }, [rows.length === 0])
  if (!rows.length) return <p ref={el}>缺少所选日期，实测值见下表。</p>
  const dates = rows.map((r) => Date.parse(r.date))
  const lo = Math.min(...dates),
    hi = Math.max(...dates)
  const max = Math.max(...rows.map((r) => r.score)),
    min = Math.min(...rows.map((r) => r.score))
  const span = max - min || Math.max(1, Math.abs(min) * 0.1)
  const x = (t) => (lo === hi ? width / 2 : 61 + ((t - lo) / (hi - lo)) * (width - 98))
  const y = (n) => 254 - ((n - min) / span) * 224
  const ticks = Math.min(width < 500 ? 3 : 6, Math.round((hi - lo) / day) + 1)
  const line = steps
    .map((r, i) => (i ? 'H' : 'M') + x(Date.parse(r.date)) + (i ? 'V' : ' ') + y(r.score))
    .join(' ')
  return (
    <div ref={el} className="track-plot" onMouseLeave={() => setHover(null)}>
      <svg width="100%" height="300" aria-label="历史成绩散点与最高纪录阶梯">
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <line
              x1="54"
              x2={width - 16}
              y1={254 - i * 56}
              y2={254 - i * 56}
              stroke="#29394f"
              strokeDasharray="3 4"
            />
            <text x="49" y={258 - i * 56} textAnchor="end">
              {number(min + (span * i) / 4)}
            </text>
          </g>
        ))}
        {Array.from({ length: ticks }, (_, i) => {
          const t = lo + ((hi - lo) * i) / Math.max(1, ticks - 1)
          return (
            <text key={i} x={x(t)} y="282" textAnchor="middle">
              {new Date(t).toISOString().slice(0, hi - lo > 365 * day ? 7 : 10)}
            </text>
          )
        })}
        {showLine && <path d={line + ' H' + x(hi)} fill="none" stroke="#f8d281" strokeWidth="2.4" />}
        {rows.map((r, i) => (
          <circle
            key={i}
            cx={x(dates[i])}
            cy={y(r.score)}
            r={hover === r ? 7 : 4.7}
            fill={color(r)}
            stroke="#0c1729"
            strokeWidth="1.2"
            onMouseEnter={() => setHover(r)}
            onClick={() => {
              setHover(r)
              onPick(r)
            }}
          />
        ))}
      </svg>
      {hover && rows.includes(hover) && (
        <div
          className="track-tip"
          style={{
            left: Math.max(0, Math.min(width - 224, x(Date.parse(hover.date)) - 106)),
            top: y(hover.score) > 135 ? 12 : 162,
          }}
        >
          <b>
            {hover.model} · {number(hover.score)} {hover.unit}
          </b>
          <br />
          {hover.date} · {hover.settings || '设置未披露'}
          <br />
          {new URL(hover.url).host} ↗ 点击查看
        </div>
      )}
    </div>
  )
}
