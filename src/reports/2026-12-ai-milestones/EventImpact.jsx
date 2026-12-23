import { useState } from "react";
import { INK, POLICY_INK, REGION, REGION_NAME, Swatch, Tip, ms, scale, useWidth, yearTicks } from "./kit.jsx";
import { fmt, pct } from "./findingsText.js";

const START = "2022-11-30";

/** Greedy label placement for the top moves: try above, then below, keep inside the plot. */
function placeTop(items, x, y, width, m, height) {
  const placed = [];
  for (const item of items) {
    const px = x(ms(item.event.date));
    const py = y(item.move * 100);
    const anchor = px > width - m.right - 120 ? "end" : px < m.left + 120 ? "start" : "middle";
    const dy = item.move >= 0 ? -12 : 18;
    const candidates = [py + dy, py - dy + (item.move >= 0 ? 6 : -6), py + dy * 2.2];
    const ly = candidates.find(
      (c) => c > m.top + 8 && c < height - m.bottom - 2 && placed.every((p) => Math.abs(p.ly - c) > 14 || Math.abs(p.px - px) > 160),
    );
    if (ly !== undefined) placed.push({ ...item, px, py, ly, anchor });
  }
  return placed;
}

/** 事件冲击：每个事件前后 5 个交易日的 SOX 涨跌（一条 % 轴）。 */
export default function EventImpact({ impact, asOf, follow = [] }) {
  const [ref, width] = useWidth(900);
  const [active, setActive] = useState(null);
  const narrow = width < 560;
  const height = narrow ? 280 : 330;
  const m = { top: 16, right: 18, bottom: 28, left: 44 };
  const moves = [...impact.moves].sort((a, b) => a.event.date.localeCompare(b.event.date));
  const lim = Math.max(10, Math.ceil((Math.max(...moves.map((d) => Math.abs(d.move) * 100), 5) + 1) / 5) * 5);
  const t0 = ms(START);
  const t1 = ms(asOf);
  const x = scale(t0, t1, m.left, width - m.right);
  const y = scale(-lim, lim, height - m.bottom, m.top);
  const ticks = yearTicks(t0, t1);
  const step = lim > 20 ? 10 : 5;
  const yTicks = [];
  for (let v = -lim; v <= lim; v += step) yTicks.push(v);
  const all = [...(impact.capability?.top || []), ...(impact.policy?.top || [])]
    .sort((a, b) => Math.abs(b.move) - Math.abs(a.move))
    .slice(0, 3);
  const labels = placeTop(all, x, y, width, m, height);
  const hasPolicy = moves.some((d) => d.event.policy);
  const fs = narrow ? 10 : 11;
  const nearest = (px, py) => {
    let best = null;
    let dist = 24 * 24;
    for (const d of moves) {
      const dx = x(ms(d.event.date)) - px;
      const dy = y(d.move * 100) - py;
      if (dx * dx + dy * dy < dist) {
        dist = dx * dx + dy * dy;
        best = d;
      }
    }
    return best;
  };
  const pick = (e) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * width;
    const py = ((e.clientY - box.top) / box.height) * height;
    setActive(nearest(px, py));
  };
  const onKey = (e) => {
    if (e.key === "Escape") return setActive(null);
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key) || !moves.length) return;
    e.preventDefault();
    const i = active ? moves.indexOf(active) : -1;
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? moves.length - 1 : Math.max(0, Math.min(moves.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
    setActive(moves[next]);
  };
  const cap = impact.capability;
  const up = moves.filter((d) => !d.event.policy && d.move > 0).length;
  const base = impact.baseline;
  const color = (d) => (d.event.policy ? POLICY_INK : REGION[d.event.region]);
  const short = (title) => (narrow && title.length > 16 ? `${title.slice(0, 15)}…` : title);

  return (
    <section className="aim-insight-chart" data-chart="impact" aria-labelledby="aim-impact-title">
      <h2 id="aim-impact-title">事件冲击：发布前后一周，半导体指数怎么走</h2>
      {cap && base && (
        <p className="aim-insight-lead">
          {cap.n} 次能力发布的中位涨跌是 {pct(cap.median)}，普通 {impact.window} 日窗口为 {pct(base.median)}；
          {fmt((1 - cap.shareAbove) * 100, 0)}% 的点落在 ±{fmt(impact.threshold * 100, 0)}% 灰带内，上涨 {up} 次、下跌 {cap.n - up} 次。单次发布与指数方向之间看不出稳定关系。
        </p>
      )}
      <div className="aim-insight-legend">
        <span>
          <Swatch color={REGION.US} />
          美国能力事件
        </span>
        <span>
          <Swatch color={REGION.CN} />
          中国能力事件
        </span>
        {hasPolicy && (
          <span>
            <Swatch color={POLICY_INK} shape="diamond" hollow />
            政策事件
          </span>
        )}
        <span>
          <Swatch color="rgba(160,178,202,0.16)" shape="band" />±{fmt(impact.threshold * 100, 0)}% 区间
        </span>
      </div>
      <div ref={ref} className="aim-insight-plot">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          tabIndex={0}
          aria-label={`事件前后 ${impact.window} 个交易日的 ${impact.symbol} 涨跌散点图，共 ${moves.length} 个事件；方向键逐个查看。`}
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
        >
          <rect
            x={m.left}
            width={width - m.left - m.right}
            y={y(impact.threshold * 100)}
            height={y(-impact.threshold * 100) - y(impact.threshold * 100)}
            fill="rgba(160,178,202,0.08)"
          />
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} stroke={v === 0 ? INK.secondary : INK.grid} strokeOpacity={v === 0 ? 0.6 : 1} />
              <text x={m.left - 6} y={y(v) + 3.5} textAnchor="end" fontSize={fs} fill={INK.secondary}>
                {v > 0 ? `+${v}` : v}%
              </text>
            </g>
          ))}
          {ticks.map(({ t, label }) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={height - m.bottom} y2={height - m.bottom + 4} stroke={INK.axis} />
              <text x={x(t)} y={height - m.bottom + 17} textAnchor="middle" fontSize={fs} fill={INK.secondary}>
                {label}
              </text>
            </g>
          ))}
          {moves.map((d) => {
            const px = x(ms(d.event.date));
            const py = y(d.move * 100);
            const on = active === d;
            return d.event.policy ? (
              <path
                key={d.event.id}
                d={`M${px} ${py - 6} L${px + 6} ${py} L${px} ${py + 6} L${px - 6} ${py} Z`}
                fill={INK.surface}
                stroke={POLICY_INK}
                strokeWidth={on ? 2.6 : 1.8}
              />
            ) : (
              <circle
                key={d.event.id}
                cx={px}
                cy={py}
                r={on ? 6.5 : 4.5}
                fill={color(d)}
                stroke={on ? INK.primary : INK.surface}
                strokeWidth={on ? 2 : 1.5}
              />
            );
          })}
          {labels.map((l) => (
            <g key={l.event.id} pointerEvents="none">
              <line x1={l.px} x2={l.px} y1={l.py + (l.ly < l.py ? -6 : 6)} y2={l.ly + (l.ly < l.py ? 3 : -11)} stroke={INK.axis} />
              <text x={l.px + (l.anchor === "end" ? 4 : l.anchor === "start" ? -4 : 0)} y={l.ly} textAnchor={l.anchor} fontSize={fs} fill={INK.primary}>
                {short(l.event.title)} <tspan fontWeight="600">{pct(l.move)}</tspan>
              </text>
            </g>
          ))}
        </svg>
        {active && (
          <Tip x={x(ms(active.event.date))} y={y(active.move * 100) - 30} width={width}>
            <div>
              <strong>{pct(active.move)}</strong> {impact.symbol} · {impact.window} 个交易日
            </div>
            <div>{active.event.title}</div>
            <small>
              {active.event.date} · {active.event.policy ? `政策 · ${active.event.company}` : `${REGION_NAME[active.event.region]} · ${active.event.company}`}
            </small>
            <small>
              {active.base.date} 收盘 → {active.end.date} 收盘
            </small>
          </Tip>
        )}
      </div>
      <p className="aim-insight-caption">
        口径：以事件日前一个交易日的收盘为基准，到从事件日起第 {impact.window} 个交易日（事件日若是交易日即为第 1 天；休市日顺延）的收盘，计算{" "}
        {impact.symbol} 价格指数涨跌。普通窗口 = 同期所有相隔 {impact.window} 个交易日的收盘对。
        {impact.noBase.length > 0 && ` ${impact.noBase.map((e) => e.title).join("、")} 在行情起点当天，无前一交易日收盘，未计入。`}
        {impact.pending.length > 0 && ` ${impact.pending.map((e) => e.title).join("、")} 截至 ${asOf} 还不满 ${impact.window} 个交易日，未计入。`}
        同期不等于因果。
      </p>
      {follow.length > 0 && (
        <p className="aim-insight-caption">
          跟进间隔：
          {follow.map((f) => `${f.label} ${f.leader.title}（${f.leader.date}）→ ${f.follower.title}（${f.follower.date}），相隔 ${f.days} 天`).join("；")}
          。只列出逐一核对过的同类能力配对，事件档案不是完整清单。
        </p>
      )}
      <details className="aim-insight-table">
        <summary>查看数据表</summary>
        <table>
          <thead>
            <tr>
              <th>事件日</th>
              <th>事件</th>
              <th>地区 / 类型</th>
              <th>基准收盘 → 第 {impact.window} 日</th>
              <th>{impact.symbol} 涨跌</th>
            </tr>
          </thead>
          <tbody>
            {moves.map((d) => (
              <tr key={d.event.id}>
                <td>{d.event.date}</td>
                <td>{d.event.title}</td>
                <td>{d.event.policy ? `政策 · ${d.event.type}` : `${REGION_NAME[d.event.region]} · ${d.event.type}`}</td>
                <td>
                  {d.base.date} → {d.end.date}
                </td>
                <td>{pct(d.move)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
