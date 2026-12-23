import { useState } from 'react'
import { INK, LineKey, RAMP, Tip, fmt, iso, ms, placeLabels, scale, short, stepPath, useWidth, yearTicks } from './chartKit.jsx'
import { valueAt, ym } from './insights.js'

const START = '2023-01-01'
const PANELS = [
  ['knowledge', '知识问答'],
  ['math', '数学'],
  ['abstract_reasoning', '抽象推理'],
  ['computer_use', '电脑操作'],
  ['coding', '软件工程'],
]

/** Colour by position in the chain: the newest benchmark gets the brightest step. */
function withColors(list) {
  const main = list.filter((b) => !b.dashed)
  return list.map((b) => {
    const i = b.dashed ? main.length - 2 : main.indexOf(b)
    return { ...b, color: RAMP[Math.max(0, RAMP.length - main.length + Math.max(0, i))] }
  })
}

export function chainSentence(list) {
  const parts = list.map((b) => {
    const name = short(b.protocol)
    const ceiling = b.ceilingBelow90 ? `（满分上限仅 ${fmt(b.ceiling, 0)}%）` : ''
    if (b.months50to90 != null) return { name, text: `${name} 从 50% 到 90% 用了 ${fmt(b.months50to90)} 个月${b.nearCeiling && b.ceiling < 100 ? `（上限 ${fmt(b.ceiling)}%，已近饱和）` : ''}`, months: b.months50to90 }
    if (b.cross[50]) return { name, text: `${name} ${ym(b.cross[50])}越过 50%，目前 ${fmt(b.best.score)}%${ceiling}` }
    if (b.best) return { name, text: `${name} 目前 ${fmt(b.best.score)}%，尚未过半${ceiling}` }
    return { name, text: `${name} 暂无成绩` }
  })
  const timed = parts.filter((p) => p.months != null)
  // "B 只用了 M 个月" when a later benchmark saturated faster than an earlier one.
  return parts
    .map((p) => {
      const earlier = timed.find((q) => q !== p && parts.indexOf(q) < parts.indexOf(p))
      return p.months != null && earlier && p.months < earlier.months ? p.text.replace('用了', '只用了') : p.text
    })
    .join('；') + '。'
}

function Panel({ title, list, asOf }) {
  const [ref, width] = useWidth(420)
  const [hover, setHover] = useState(null)
  const narrow = width < 380
  const gutter = narrow ? 112 : 150
  const m = { top: 12, right: gutter, bottom: 26, left: 34 }
  const height = 210
  const t0 = ms(START)
  const t1 = ms(asOf)
  const x = scale(t0, t1, m.left, width - m.right)
  const y = scale(0, 100, height - m.bottom, m.top)
  const ticks = yearTicks(t0, t1, width - m.left - m.right)
  const fs = 10
  const ends = list
    .filter((b) => b.best)
    .map((b) => ({ ...b, y: y(valueAt(b.steps, asOf).score), priority: b.order + (b.dashed ? 0 : 5) }))
  const labels = placeLabels(ends, 12, 50, 6, height - m.bottom)
  const move = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * width
    const t = Math.max(t0, Math.min(t1, x.invert(px)))
    setHover({ t, px: x(t), py: ((e.clientY - box.top) / box.height) * height })
  }
  return (
    <div className="insight-panel">
      <h3>{title}</h3>
      <div ref={ref} className="insight-plot">
        <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={`${title}基准接力`} onPointerMove={move} onPointerLeave={() => setHover(null)}>
          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke={v ? INK.grid : INK.axis} />
              <text x={m.left - 5} y={y(v) + 3} textAnchor="end" fontSize={fs} fill={INK.secondary}>{v}%</text>
            </g>
          ))}
          {[80, 90].map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke={INK.secondary} strokeWidth="1" strokeDasharray="6 4" opacity="0.5" />
              <text x={m.left - 5} y={y(v) + 3} textAnchor="end" fontSize={fs - 1} fill={INK.secondary}>{v}</text>
            </g>
          ))}
          {ticks.filter((tk) => !tk.label.includes('.')).map(({ t, label }) => (
            <text key={t} x={x(t)} y={height - m.bottom + 16} textAnchor="middle" fontSize={fs} fill={INK.secondary}>{label}</text>
          ))}
          {list.map((b) => (
            <path key={b.protocol} d={stepPath(b.steps, t0, t1, x, y)} fill="none" stroke={b.color} strokeWidth="2" strokeDasharray={b.dashed ? '5 3' : undefined} strokeLinejoin="round" />
          ))}
          {labels.map((l) => (
            <g key={l.protocol}>
              <circle cx={width - m.right} cy={l.y} r="4" fill={l.color} stroke="#101c30" strokeWidth="2" />
              {Math.abs(l.ly - l.y) > 2 && <line x1={width - m.right + 4} x2={width - m.right + 10} y1={l.y} y2={l.ly} stroke={INK.axis} />}
              <text x={width - m.right + 12} y={l.ly + 3.5} fontSize={fs} fill={INK.primary}>
                {short(l.protocol)}{narrow && l.status === 'historical' ? '' : ` ${fmt(valueAt(l.steps, asOf).score, 0)}%`}
                {l.status === 'historical' && <tspan fill={INK.secondary}> 历史</tspan>}
              </text>
            </g>
          ))}
          {hover && <line x1={hover.px} x2={hover.px} y1={m.top} y2={height - m.bottom} stroke={INK.secondary} />}
          <rect x={m.left} y={m.top} width={Math.max(0, width - m.left - m.right)} height={height - m.top - m.bottom} fill="transparent" />
        </svg>
        {hover && (
          <Tip x={hover.px} y={hover.py - 30} width={width}>
            <b>{iso(hover.t)}</b>
            {list.map((b) => {
              const s = valueAt(b.steps, iso(hover.t))
              return (
                <div key={b.protocol}>
                  <LineKey color={b.color} dashed={b.dashed} />
                  <strong>{s ? `${fmt(s.score)}%` : '—'}</strong> {short(b.protocol)}
                  {s && <small> · {s.model}</small>}
                </div>
              )
            })}
          </Tip>
        )}
      </div>
      <p className="insight-sentence">{chainSentence(list)}</p>
    </div>
  )
}

/** 基准接力：每条能力链上的基准 SOTA（按模型发布日的纪录）。 */
export default function Relay({ insights, asOf }) {
  const chains = insights.relay
  const panels = PANELS.map(([key, title]) => {
    const list = [...(chains[key] || []), ...(key === 'coding' ? (chains.coding_terminal || []).map((b) => ({ ...b, dashed: true })) : [])]
    return { key, title, list: withColors(list) }
  }).filter((p) => p.list.length)
  const all = panels.flatMap((p) => p.list.map((b) => ({ ...b, chain: p.title })))
  return (
    <section className="track-panel insight-chart" data-chart="relay">
      <h2>基准接力：旧基准饱和，新基准接棒</h2>
      <p>
        每条线是该基准按模型发布日累计的最高分。颜色越亮越新；虚线为 80% 与 90%。一条线贴近顶部，说明这个基准已经饱和，同一能力要靠右边更亮的新基准继续衡量。每格下方比较新旧基准从过半到 90% 用了多久。
      </p>
      <div className="insight-legend">
        <span><LineKey color={RAMP[1]} />较早的基准</span>
        <span><LineKey color={RAMP[3]} />最新的基准</span>
        <span><LineKey color={RAMP[2]} dashed />终端编程（TB 2.0 = Terminal-Bench 2.0）</span>
      </div>
      <div className="insight-grid">
        {panels.map((p) => (
          <Panel key={p.key} title={p.title} list={p.list} asOf={asOf} />
        ))}
      </div>
      <p className="track-caption">
        越线日期按模型发布日计，可能早于基准本身发布（基准发布后补测旧模型）。「历史」表示该基准已停止更新或被新版取代。满分上限低于 100% 的基准（题目有误或无法判定）注明上限。
      </p>
      <details>
        <summary>查看数据表</summary>
        <div className="track-scroll">
          <table>
            <thead>
              <tr><th>能力链</th><th>基准</th><th>状态</th><th>当前最高</th><th>模型</th><th>越过 50%</th><th>越过 80%</th><th>越过 90%</th><th>50→90（月）</th><th>上限</th></tr>
            </thead>
            <tbody>
              {all.map((b) => (
                <tr key={b.protocol}>
                  <td>{b.chain}</td><td>{b.protocol}</td><td>{b.status === 'historical' ? '历史' : '在用'}</td>
                  <td>{b.best ? `${fmt(b.best.score)}%` : '—'}</td><td>{b.best?.model || '—'}</td>
                  <td>{b.cross[50] || '—'}</td><td>{b.cross[80] || '—'}</td><td>{b.cross[90] || '—'}</td>
                  <td>{b.months50to90 ?? '—'}</td><td>{b.ceiling != null ? `${b.ceiling}%` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
