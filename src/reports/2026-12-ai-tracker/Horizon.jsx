import { useState } from 'react'
import { INK, LineKey, Tip, fmt, ms, scale, useWidth, yearTicks } from './chartKit.jsx'
import { DAY, TH2 } from './insights.js'

const START = '2023-01-01'
const COLOR = { v11: '#9887ef', th2: '#00a888' }
const TICKS = [
  [1 / 60, '1 分钟'],
  [10 / 60, '10 分钟'],
  [1, '1 小时'],
  [8, '8 小时'],
  [40, '40 小时'],
  [160, '160 小时'],
  [640, '640 小时'],
]
const V11_LIMIT = 16 // hours; METR flags v1.1 estimates above this as unreliable
const h = (m) => m / 60
const hoursText = (v) => (v < 1 ? `${fmt(v * 60, 0)} 分钟` : `${fmt(v, v >= 10 ? 0 : 1)} 小时`)

/** 自主任务时长：METR 50% 时长（对数轴，小时）与翻倍趋势。 */
export default function Horizon({ insights, metrRows, asOf }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const hz = insights.horizon
  const narrow = width < 560
  const m = { top: 16, right: narrow ? 14 : 24, bottom: 30, left: narrow ? 58 : 66 }
  const height = narrow ? 320 : 380
  const t0 = ms(START)
  const t1 = ms(asOf)
  const th2 = metrRows
    .filter((r) => r.protocol === TH2 && r.release && r.release <= asOf && r.score > 0)
    .map((r) => ({ ...r, series: 'th2', frontier: hz.th2.some((s) => s.row === r) }))
  const v11 = hz.v11.map((s) => ({ ...s.row, series: 'v11', frontier: true }))
  const pts = [...v11, ...th2].filter((r) => ms(r.release) >= t0)
  const top = Math.max(...pts.map((r) => h(r.score)), 1)
  const yMax = TICKS.find(([v]) => v >= top * 2.5)?.[0] ?? TICKS.at(-1)[0]
  const yMin = TICKS[0][0]
  const x = scale(t0, t1, m.left, width - m.right)
  const ly = scale(Math.log2(yMin), Math.log2(yMax), height - m.bottom, m.top)
  const y = (hours) => ly(Math.log2(Math.min(yMax, Math.max(yMin, hours))))
  const xTicks = yearTicks(t0, t1, width - m.left - m.right)
  const fs = narrow ? 10 : 11
  const fit = hz.fit
  const fitFrom = Math.max(t0, ms(hz.windowStart || START))
  const fitY = (t) => h(2 ** (fit.intercept + fit.slope * (t / DAY)))
  const lastTh2 = hz.th2.at(-1)
  const shownTicks = TICKS.filter(([v]) => v <= yMax)
  const ratios = shownTicks.slice(1).map(([v], k) => Math.round(v / shownTicks[k][0]))
  const ratioText = ratios.length
    ? Math.min(...ratios) === Math.max(...ratios)
      ? `${ratios[0]} 倍`
      : `${Math.min(...ratios)}–${Math.max(...ratios)} 倍`
    : null
    const near = hover && pts.reduce((a, r) => (!a || Math.hypot(x(ms(r.release)) - hover.px, y(h(r.score)) - hover.py) < Math.hypot(x(ms(a.release)) - hover.px, y(h(a.score)) - hover.py) ? r : a), null)
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    setHover({ px: ((e.clientX - box.left) / box.width) * width, py: ((e.clientY - box.top) / box.height) * height })
  }
  const close = near && Math.hypot(x(ms(near.release)) - hover.px, y(h(near.score)) - hover.py) < 28 ? near : null

  return (
    <section className="track-panel insight-chart" data-chart="horizon">
      <h2>自主任务时长</h2>
      <p>
        纵轴（对数）是人类专家完成某项任务所需的时间；模型在这类任务上有 50% 成功率，就记为它的「时长」。
        {ratioText && `刻度按常用时长取值，相邻两条刻度线相差 ${ratioText}。`}
      </p>
      <div className="insight-legend">
        <span><LineKey color={COLOR.th2} />Time Horizon 2（含 95% 区间）</span>
        <span><LineKey color={COLOR.v11} />Time Horizon v1.1 前沿（历史）</span>
        {fit && <span><LineKey color={INK.primary} dashed />翻倍趋势</span>}
      </div>
      <div ref={ref} className="insight-plot">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={`最新时长约 ${hoursText(hz.latest?.hours || 0)}`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {TICKS.filter(([v]) => v <= yMax).map(([v, label]) => (
            <g key={label}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke={INK.grid} />
              <text x={m.left - 6} y={y(v) + 4} textAnchor="end" fontSize={fs} fill={INK.secondary}>{label}</text>
            </g>
          ))}
          {xTicks.map(({ t, label }) => (
            <text key={t} x={x(t)} y={height - m.bottom + 18} textAnchor="middle" fontSize={fs} fill={INK.secondary}>{label}</text>
          ))}
          <line x1={m.left} x2={width - m.right} y1={height - m.bottom} y2={height - m.bottom} stroke={INK.axis} />
          <line x1={m.left} x2={width - m.right} y1={y(V11_LIMIT)} y2={y(V11_LIMIT)} stroke={INK.secondary} strokeWidth="1.5" strokeDasharray="6 4" opacity="0.7" />
          <text x={m.left + 4} y={y(V11_LIMIT) - 5} fontSize={fs - 1} fill={INK.secondary}>v1.1 可靠上限 {V11_LIMIT} 小时</text>
          {fit && (
            <path
              d={`M${x(fitFrom)} ${y(fitY(fitFrom))} L${x(t1)} ${y(fitY(t1))}`}
              stroke={INK.primary}
              strokeWidth="1.5"
              strokeDasharray="6 4"
              opacity="0.8"
              fill="none"
            />
          )}
          {th2.map((r) => {
            const cx = x(ms(r.release))
            const hiClipped = h(r.confidence_high) > yMax
            return (
              <g key={r.model + r.release}>
                <line x1={cx} x2={cx} y1={y(h(r.confidence_low))} y2={y(h(r.confidence_high))} stroke={COLOR.th2} strokeWidth="1.5" opacity="0.6" />
                {hiClipped && <path d={`M${cx - 4} ${m.top + 6} L${cx} ${m.top} L${cx + 4} ${m.top + 6}`} stroke={COLOR.th2} fill="none" strokeWidth="1.5" />}
              </g>
            )
          })}
          {v11.filter((r) => ms(r.release) >= t0).map((r) => (
            <circle key={'v' + r.model} cx={x(ms(r.release))} cy={y(h(r.score))} r="4" fill={COLOR.v11} stroke="#101c30" strokeWidth="2" />
          ))}
          {th2.map((r) => (
            <circle key={'t' + r.model + r.release} cx={x(ms(r.release))} cy={y(h(r.score))} r={r.frontier ? 4.5 : 3.5} fill={r.frontier ? COLOR.th2 : '#101c30'} stroke={COLOR.th2} strokeWidth="2" />
          ))}
          {lastTh2 && (
            <text x={x(ms(lastTh2.date)) - 8} y={y(h(lastTh2.score)) + 4} textAnchor="end" fontSize={fs} fill={INK.primary} fontWeight="600" stroke="#101c30" strokeWidth="4" paintOrder="stroke">
              {narrow ? '' : `${lastTh2.model} `}{hoursText(h(lastTh2.score))}
            </text>
          )}
          {fit && (
            <text x={width - m.right} y={height - m.bottom - 8} textAnchor="end" fontSize={fs} fill={INK.primary} stroke="#101c30" strokeWidth="4" paintOrder="stroke">
              趋势：每 {fmt(hz.doublingMonths)} 个月翻倍
            </text>
          )}
          {close && <circle cx={x(ms(close.release))} cy={y(h(close.score))} r="8" fill="none" stroke={INK.primary} strokeWidth="1.5" />}
          <rect x={m.left} y={m.top} width={Math.max(0, width - m.left - m.right)} height={height - m.top - m.bottom} fill="transparent" />
        </svg>
        {close && (
          <Tip x={x(ms(close.release))} y={y(h(close.score)) - 30} width={width}>
            <strong>{hoursText(h(close.score))}</strong> · {close.model}
            <div>{close.series === 'th2' ? 'Time Horizon 2 · 50%' : 'Time Horizon v1.1 · 50%'} · 发布 {close.release}</div>
            {close.confidence_low != null && (
              <div>95% 区间 {hoursText(h(close.confidence_low))} – {hoursText(h(close.confidence_high))}</div>
            )}
          </Tip>
        )}
      </div>
      <p className="track-caption">
        趋势线：{hz.basis}的 log₂(分钟) 对发布日做最小二乘拟合。v1.1 任务集超过 {V11_LIMIT} 小时的估计不可靠；Time Horizon 2 的置信区间很宽，上沿超出图框的用箭头表示。空心点为未刷新纪录的 TH2 测评。
      </p>
      <details>
        <summary>查看数据表</summary>
        <div className="track-scroll">
          <table>
            <thead><tr><th>发布日期</th><th>模型</th><th>协议</th><th>时长（小时）</th><th>95% 区间（小时）</th><th>是否纪录</th></tr></thead>
            <tbody>
              {[...pts].sort((a, b) => b.release.localeCompare(a.release)).map((r) => (
                <tr key={r.series + r.model + r.release}>
                  <td>{r.release}</td><td>{r.model}</td><td>{r.series === 'th2' ? 'TH2 50%' : 'v1.1 50%'}</td>
                  <td>{fmt(h(r.score), 2)}</td>
                  <td>{r.confidence_low != null ? `${fmt(h(r.confidence_low), 2)} – ${fmt(h(r.confidence_high), 1)}` : '—'}</td>
                  <td>{r.frontier ? '是' : '否'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
