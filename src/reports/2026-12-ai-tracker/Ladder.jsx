import { useState } from 'react'
import { INK, LineKey, REGION, Tip, fmt, iso, ms, placeLabels, scale, short, stepPath, useWidth, yearTicks } from './chartKit.jsx'
import { valueAt } from './insights.js'

const START = '2023-01-01'

/** 难度阶梯：美国 / 中国前沿 ECI 与各基准难度（EDI）。 */
export default function Ladder({ insights, asOf }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const { us, cn, points, summary } = insights.gap
  const { rungs } = insights.ladder
  const narrow = width < 560
  const gutter = narrow ? 82 : 172
  const m = { top: 18, right: gutter, bottom: 30, left: 38 }
  const height = narrow ? 340 : 420
  const t0 = ms(START)
  const t1 = ms(asOf)
  const shown = (steps) => steps.filter((s) => ms(s.date) <= t1)
  const inWindow = [...shown(us), ...shown(cn)].filter((s) => ms(s.date) >= t0).map((s) => s.score)
  const carried = [valueAt(us, START), valueAt(cn, START)].filter(Boolean).map((s) => s.score)
  const values = [...inWindow, ...carried, ...rungs.map((r) => r.edi)]
  const lo = Math.floor((Math.min(...values) - 3) / 10) * 10
  const hi = Math.ceil((Math.max(...values) + 3) / 10) * 10
  const x = scale(t0, t1, m.left, width - m.right)
  const y = scale(lo, hi, height - m.bottom, m.top)
  const yTicks = []
  for (let v = lo; v <= hi; v += narrow ? 20 : 10) yTicks.push(v)
  const xTicks = yearTicks(t0, t1, width - m.left - m.right)
  const fontSize = narrow ? 10 : 11

  // Rung labels in the right gutter: current/next rung and active benchmarks win collisions.
  const labels = placeLabels(
    rungs.map((r) => ({
      ...r,
      y: y(r.edi),
      priority:
        (r.protocol === insights.ladder.passed?.protocol || r.protocol === insights.ladder.next?.protocol ? 10 : 0) +
        (r.status === 'active' ? 2 : 0) +
        r.edi / 1000,
    })),
    fontSize + 3,
    narrow ? 4 : 7,
    m.top - 4,
    height - m.bottom + 4,
  )

  const latest = points.at(-1)
  const bracket = latest?.usDate && latest.lagDays > 0 ? latest : null
  const usEnd = valueAt(us, asOf)
  const cnEnd = valueAt(cn, asOf)

  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * width
    const t = Math.max(t0, Math.min(t1, x.invert(px)))
    setHover({ t, px: x(t), py: ((e.clientY - box.top) / box.height) * height })
  }
  const at = hover && { us: valueAt(us, iso(hover.t)), cn: valueAt(cn, iso(hover.t)) }

  return (
    <section className="track-panel insight-chart" data-chart="ladder">
      <h2>难度阶梯：前沿能力 vs 基准难度</h2>
      <p>
        阶梯线是按模型发布日累计的最高 ECI。虚线是各基准的难度：模型 ECI 达到这条线时，预计在该基准上得分约 50%。
        前沿越过一条虚线，就意味着这个基准开始失去区分度。
      </p>
      <div className="insight-legend">
        <span><LineKey color={REGION.US} />美国前沿</span>
        <span><LineKey color={REGION.CN} />中国前沿</span>
        <span><LineKey color={INK.secondary} dashed />基准难度（50% 线）</span>
      </div>
      <div ref={ref} className="insight-plot">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          aria-label={`美国前沿 ECI ${fmt(usEnd?.score)}，中国前沿 ${fmt(cnEnd?.score)}`}
          onPointerMove={move}
          onPointerLeave={() => setHover(null)}
        >
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke={INK.grid} />
              <text x={m.left - 6} y={y(v) + 4} textAnchor="end" fontSize={fontSize} fill={INK.secondary}>{v}</text>
            </g>
          ))}
          {xTicks.map(({ t, label }) => (
            <text key={t} x={x(t)} y={height - m.bottom + 18} textAnchor="middle" fontSize={fontSize} fill={INK.secondary}>{label}</text>
          ))}
          <line x1={m.left} x2={width - m.right} y1={height - m.bottom} y2={height - m.bottom} stroke={INK.axis} />
          {rungs.map((r) => (
            <line key={r.protocol} x1={m.left} x2={width - m.right} y1={y(r.edi)} y2={y(r.edi)} stroke={INK.secondary} strokeWidth="1.5" strokeDasharray="6 4" opacity="0.55" />
          ))}
          {labels.map((l) => (
            <g key={l.protocol}>
              <line x1={width - m.right} x2={width - m.right + 6} y1={y(l.edi)} y2={l.ly} stroke={INK.axis} />
              <text x={width - m.right + 9} y={l.ly + 4} fontSize={fontSize} fill={l.state === 'passed' ? INK.secondary : INK.primary}>
                {narrow ? short(l.protocol) : `${l.protocol} · ${fmt(l.edi, 0)}`}
              </text>
            </g>
          ))}
          <path d={stepPath(us, t0, t1, x, y)} fill="none" stroke={REGION.US} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          <path d={stepPath(cn, t0, t1, x, y)} fill="none" stroke={REGION.CN} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          {bracket && (
            <g className="insight-bracket">
              <line x1={x(ms(bracket.usDate))} x2={x(ms(bracket.date))} y1={y(bracket.score)} y2={y(bracket.score)} stroke={INK.primary} strokeWidth="1.5" />
              {[bracket.usDate, bracket.date].map((d) => (
                <line key={d} x1={x(ms(d))} x2={x(ms(d))} y1={y(bracket.score) - 5} y2={y(bracket.score) + 5} stroke={INK.primary} strokeWidth="1.5" />
              ))}
              <text x={(x(ms(bracket.usDate)) + x(ms(bracket.date))) / 2} y={y(bracket.score) + 17} textAnchor="middle" fontSize={fontSize + 1} fontWeight="600" fill={INK.primary} stroke="#101c30" strokeWidth="4" paintOrder="stroke">
                ≈{fmt(bracket.lagDays / 30.4375, 0)} 个月
              </text>
            </g>
          )}
          {[
            ['US', usEnd, '美国'],
            ['CN', cnEnd, '中国'],
          ].map(([k, s, name]) =>
            s ? (
              <g key={k}>
                <circle cx={x(Math.max(t0, ms(s.date)))} cy={y(s.score)} r="4.5" fill={REGION[k]} stroke="#101c30" strokeWidth="2" />
                <text x={width - m.right - 4} y={y(s.score) - 7} textAnchor="end" fontSize={fontSize} fill={INK.primary} stroke="#101c30" strokeWidth="4" paintOrder="stroke">
                  {name} {fmt(s.score)}
                </text>
              </g>
            ) : null,
          )}
          {hover && <line x1={hover.px} x2={hover.px} y1={m.top} y2={height - m.bottom} stroke={INK.secondary} strokeWidth="1" />}
          <rect x={m.left} y={m.top} width={Math.max(0, width - m.left - m.right)} height={height - m.top - m.bottom} fill="transparent" />
        </svg>
        {hover && (
          <Tip x={hover.px} y={hover.py - 40} width={width}>
            <b>{iso(hover.t)}</b>
            {[
              ['美国', 'US', at.us],
              ['中国', 'CN', at.cn],
            ].map(([name, k, s]) => (
              <div key={k}>
                <LineKey color={REGION[k]} />
                <strong>{s ? fmt(s.score) : '—'}</strong> {name} · {s ? `${s.model}（${s.date}）` : '暂无'}
              </div>
            ))}
          </Tip>
        )}
      </div>
      {summary && (
        <p className="track-caption">
          括号：中国最新纪录 {summary.model}（{summary.date}，{fmt(summary.score)}）对应的美国同等水平最早出现在 {summary.usDate}（{summary.usModel}）。
          {narrow && ' 窄屏只显示部分基准名，完整列表见下表。'}
        </p>
      )}
      <details>
        <summary>查看数据表</summary>
        <div className="track-scroll">
          <table>
            <thead>
              <tr><th>中国纪录日期</th><th>中国模型</th><th>ECI</th><th>美国首次达到</th><th>美国模型</th><th>滞后（月）</th></tr>
            </thead>
            <tbody>
              {[...points].reverse().map((p) => (
                <tr key={p.date + p.model}>
                  <td>{p.date}</td><td>{p.model}</td><td>{fmt(p.score)}</td><td>{p.usDate || '—'}</td><td>{p.usModel || '—'}</td>
                  <td>{p.lagDays == null ? '—' : fmt(p.lagDays / 30.4375)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead><tr><th>基准</th><th>难度（ECI）</th><th>状态</th><th>实测最高</th><th>是否越过</th></tr></thead>
            <tbody>
              {[...rungs].reverse().map((r) => (
                <tr key={r.protocol}>
                  <td>{r.protocol}</td><td>{fmt(r.edi)}</td><td>{r.status === 'historical' ? '历史' : '在用'}</td>
                  <td>{r.best == null ? '—' : `${fmt(r.best)}%`}</td>
                  <td>{{ passed: '是', predicted: 'ECI 已越过，实测未过半', ahead: '否' }[r.state]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table>
            <thead><tr><th>美国纪录日期</th><th>模型</th><th>ECI</th></tr></thead>
            <tbody>
              {[...us].reverse().map((s) => (
                <tr key={s.date + s.model}><td>{s.date}</td><td>{s.model}</td><td>{fmt(s.score)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
