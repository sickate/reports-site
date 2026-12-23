import { fmt, short } from './chartKit.jsx'
import { ym } from './insights.js'

const hoursText = (h) => (h >= 10 ? fmt(h, 0) : fmt(h, 1))

/** Four headline findings; every number comes from `insights()`. */
export function findings(i) {
  const cards = []
  const g = i.gain
  if (g)
    cards.push({
      key: 'frontier',
      label: '前沿能力',
      value: fmt(g.now.score),
      unit: 'ECI',
      delta: g.gain != null ? `一年 +${fmt(g.gain)}` : null,
      text:
        g.gain != null
          ? `美国前沿模型 ${g.now.model} 的 ECI 达到 ${fmt(g.now.score)}，比一年前的纪录（${g.before.model}，${fmt(g.before.score)}）高 ${fmt(g.gain)} 点。`
          : `美国前沿模型 ${g.now.model} 的 ECI 为 ${fmt(g.now.score)}；一年前尚无基线。`,
      source: 'Epoch Capabilities Index · 美国机构模型 · 按发布日的纪录',
    })
  const s = i.gap.summary
  if (s)
    cards.push({
      key: 'gap',
      label: '中美差距',
      value: s.latestLagMonths != null ? `≈${fmt(s.latestLagMonths, 0)}` : '领先',
      unit: s.latestLagMonths != null ? '个月' : '',
      delta: `分差 ${fmt(s.gap)} 点`,
      text:
        s.latestLagMonths != null
          ? `中国最强模型 ${s.model}（${ym(s.date)}，ECI ${fmt(s.score)}）相当于美国约 ${fmt(s.latestLagMonths, 0)} 个月前的水平（${s.usModel}，${ym(s.usDate)}）。近 ${s.lagSample} 次中国纪录的中位滞后 ${fmt(s.medianLagMonths)} 个月，当前分差 ${fmt(s.gap)} 点。`
          : `中国最强模型 ${s.model}（ECI ${fmt(s.score)}）发布时美国尚无同等水平的模型。`,
      source: 'Epoch Capabilities Index · 按机构所在国 · 滞后 = 美国纪录首次达到同分的日期差',
    })
  const h = i.horizon
  if (h.latest)
    cards.push({
      key: 'horizon',
      label: '自主任务时长',
      value: `≈${hoursText(h.latest.hours)}`,
      unit: '小时',
      delta: h.doublingMonths ? `每 ${fmt(h.doublingMonths)} 个月翻倍` : null,
      text: `${h.latest.model} 能以 50% 成功率完成人类专家约 ${hoursText(h.latest.hours)} 小时的任务；按 ${h.basis}拟合，时长约每 ${fmt(h.doublingMonths)} 个月翻一番。95% 区间 ${hoursText(h.latest.low)}–${fmt(h.latest.high, 0)} 小时，越长的任务越难估准。`,
      source: `METR ${h.fallback ? 'Time Horizon v1.1' : 'Time Horizon 2'} · 50% 成功率`,
    })
  const l = i.ladder
  const status = Object.fromEntries((i.benchMeta || []).map((b) => [b.protocol, b.status]))
  const newer = l.uncalibrated.filter((p) => status[p] !== 'historical')
  if (l.rungs.length && l.frontier != null) {
    const rung = (r) => `${r.protocol}（难度 ${fmt(r.edi)}，实测最高 ${fmt(r.best)}%）`
    const head = l.passed
      ? `美国前沿 ECI ${fmt(l.frontier)}；实测已过半的最难基准是 ${rung(l.passed)}`
      : `美国前沿 ECI ${fmt(l.frontier)}；尚无已标定基准实测过半`
    const predicted = l.predicted.length
      ? `。按 ECI 推算已越过、但实测尚未过半：${l.predicted.map(rung).join('、')}`
      : ''
    const tail = l.next
      ? `。下一级是 ${l.next.protocol}（${fmt(l.next.edi)}），还差 ${fmt(l.next.edi - l.frontier)} 点。`
      : l.predicted.length
        ? `${newer.length ? `；在用的 ${newer.map(short).join('、')} 尚无难度标定` : ''}。`
        : `，全部 ${l.rungs.length} 个已标定基准都已实测过半${newer.length ? `；在用的 ${newer.map(short).join('、')} 尚无难度标定，是下一批衡量前沿的基准` : '，需要更难的新基准'}。`
    cards.push({
      key: 'ladder',
      label: '难度阶梯',
      value: `${l.passedCount}/${l.rungs.length}`,
      unit: '实测越过',
      delta: l.predicted.length
        ? `另 ${l.predicted.length} 个仅按 ECI 推算越过`
        : l.next
          ? `下一级 ${short(l.next.protocol)}`
          : '已越过全部',
      text: head + predicted + tail,
      source: '难度 = 模型约有 50% 得分时对应的 ECI（Epoch 拟合）；越过 = 某模型实测最高分 ≥ 50%',
    })
  }
  return cards
}

export default function Findings({ insights }) {
  const cards = findings(insights)
  return (
    <section className="insight-findings" aria-label="核心结论">
      {cards.map((c) => (
        <article key={c.key} className="insight-card" data-finding={c.key}>
          <small>{c.label}</small>
          <div className="insight-value">
            <strong>{c.value}</strong>
            {c.unit && <span>{c.unit}</span>}
          </div>
          {c.delta && <div className="insight-delta">{c.delta}</div>}
          <p>{c.text}</p>
          <small className="insight-source">{c.source}</small>
        </article>
      ))}
    </section>
  )
}
