import { useState } from "react";
import prices from "./prices.json";
import { BAR, INK, Swatch, Tip, useWidth } from "./kit.jsx";
import { fmt, times } from "./findingsText.js";

const LOG_TICKS = [1, 2, 5, 10, 20, 50, 100];

/** Rows grouped by segment; segments ordered by their best full-history member. */
function grouped(chain) {
  const groups = new Map();
  for (const row of chain) {
    if (!groups.has(row.group)) groups.set(row.group, []);
    groups.get(row.group).push(row);
  }
  const best = (rows) => Math.max(...rows.map((r) => (r.sinceListing ? 0 : r.multiple)));
  return [...groups.entries()]
    .sort((a, b) => best(b[1]) - best(a[1]))
    .map(([group, rows]) => ({ group, rows: [...rows].sort((a, b) => b.multiple - a.multiple) }));
}

/** 产业链分化：每个标的自 ChatGPT 发布以来的累计倍数（对数刻度，一条轴）。 */
export default function ChainBars({ chain, asOf }) {
  const [ref, width] = useWidth(720);
  const [hover, setHover] = useState(null);
  const narrow = width < 520;
  const groups = grouped(chain);
  const rowH = 28;
  const groupGap = 10;
  const m = { top: 26, right: narrow ? 58 : 70, bottom: 8, left: narrow ? 104 : 150 };
  let cursor = m.top;
  const layout = groups.map((g) => {
    const top = cursor;
    const rows = g.rows.map((row, i) => ({ ...row, y: top + i * rowH }));
    cursor += g.rows.length * rowH + groupGap;
    return { ...g, top, rows };
  });
  const height = cursor - groupGap + m.bottom;
  const max = Math.max(2, ...chain.map((r) => r.multiple));
  const lo = Math.log(1);
  const hi = Math.log(max * 1.08);
  const x = (v) => m.left + ((Math.log(Math.max(1, v)) - lo) / (hi - lo)) * (width - m.left - m.right);
  const ticks = LOG_TICKS.filter((t) => t <= max * 1.08);
  const fs = narrow ? 11 : 12;
  const listed = chain.filter((r) => r.sinceListing);
  const show = (row) => setHover({ row, px: x(row.multiple), py: row.y });

  return (
    <section className="aim-insight-chart" data-chart="chain" aria-labelledby="aim-chain-title">
      <h2 id="aim-chain-title">产业链分化：谁吃到了 AI 行情</h2>
      <p className="aim-insight-lead">
        自 ChatGPT 发布（{chain.find((r) => !r.sinceListing)?.start.date}）收盘起，到 {chain[0]?.end.date}{" "}
        收盘的累计倍数。横轴为对数刻度：每一格代表翻倍或五倍，长度差异按比例而不是按差值。
      </p>
      <div className="aim-insight-legend">
        <span>
          <Swatch color={BAR} shape="rect" />
          自 2022-11-30 起
        </span>
        {listed.length > 0 && (
          <span>
            <svg width="12" height="12" aria-hidden="true" className="aim-swatch">
              <rect x="0" y="2" width="12" height="8" rx="2" fill="url(#aim-hatch)" stroke={BAR} />
            </svg>
            自上市日起（{listed.map((r) => r.symbol).join("、")}，不参与比较）
          </span>
        )}
      </div>
      <div ref={ref} className="aim-insight-plot">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          width="100%"
          height={height}
          role="img"
          aria-label={`产业链累计倍数：${chain.map((r) => `${r.symbol} ${times(r.multiple)}`).join("，")}`}
        >
          <defs>
            <pattern id="aim-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" fill={INK.surface} />
              <line x1="0" y1="0" x2="0" y2="6" stroke={BAR} strokeWidth="3" />
            </pattern>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={m.top - 6} y2={height - m.bottom} stroke={t === 1 ? INK.axis : INK.grid} />
              <text x={x(t)} y={m.top - 12} textAnchor="middle" fontSize={fs - 1} fill={INK.secondary}>
                ×{t}
              </text>
            </g>
          ))}
          {layout.map((g) => (
            <g key={g.group}>
              <text x={4} y={g.top + rowH / 2 + 4} fontSize={fs - 1} fill={INK.secondary}>
                {g.group}
              </text>
              {g.rows.length > 1 && (
                <line x1={2} x2={2} y1={g.top + 4} y2={g.top + g.rows.length * rowH - 4} stroke={INK.axis} />
              )}
              {g.rows.map((row) => {
                const x0 = x(1);
                const x1 = Math.max(x0 + 4, x(row.multiple));
                const y = row.y + 6;
                const h = rowH - 12;
                const active = hover?.row.symbol === row.symbol;
                return (
                  <g
                    key={row.symbol}
                    className="aim-bar-row"
                    tabIndex={0}
                    role="img"
                    aria-label={`${row.group} ${row.symbol}：${times(row.multiple)}（${row.start.date} 至 ${row.end.date}${row.sinceListing ? "，自上市日起" : ""}）`}
                    onPointerEnter={() => show(row)}
                    onPointerDown={() => show(row)}
                    onPointerLeave={() => setHover(null)}
                    onFocus={() => show(row)}
                    onBlur={() => setHover(null)}
                  >
                    <rect x={0} y={row.y} width={width} height={rowH} fill={active ? "rgba(160,178,202,0.07)" : "transparent"} />
                    <text x={m.left - 8} y={row.y + rowH / 2 + 4} textAnchor="end" fontSize={fs} fill={INK.primary} fontWeight="600">
                      {row.symbol}
                    </text>
                    <path
                      d={`M${x0} ${y} H${x1 - 4} a4 4 0 0 1 4 4 V${y + h - 4} a4 4 0 0 1 -4 4 H${x0} Z`}
                      fill={row.sinceListing ? "url(#aim-hatch)" : BAR}
                      stroke={row.sinceListing ? BAR : "none"}
                      strokeWidth="1"
                      opacity={active || !hover ? 1 : 0.75}
                    />
                    <text x={x1 + 6} y={row.y + rowH / 2 + 4} fontSize={fs} fill={INK.primary}>
                      {times(row.multiple)}
                      {row.sinceListing && !narrow && (
                        <tspan fill={INK.secondary} fontSize={fs - 2}>
                          {" "}
                          上市以来
                        </tspan>
                      )}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
        {hover && (
          <Tip x={hover.px} y={hover.py - 4} width={width}>
            <div>
              <strong>{times(hover.row.multiple)}</strong> {hover.row.symbol} · {hover.row.group}
            </div>
            <div>{prices[hover.row.symbol]?.name}</div>
            <div>
              {hover.row.start.date} → {hover.row.end.date}，累计{" "}
              {fmt((hover.row.multiple - 1) * 100, 0)}%
            </div>
            {hover.row.sinceListing && <small>起点为上市首个交易日，与其他标的不同期。</small>}
          </Tip>
        )}
      </div>
      <p className="aim-insight-caption">
        收盘价按拆股调整、不含分红再投资；指数为价格指数。倍数 = 截至 {asOf} 前最后一个收盘 ÷ 起点收盘。
      </p>
      <details className="aim-insight-table">
        <summary>查看数据表</summary>
        <table>
          <thead>
            <tr>
              <th>板块</th>
              <th>标的</th>
              <th>起点</th>
              <th>终点</th>
              <th>倍数</th>
            </tr>
          </thead>
          <tbody>
            {chain.map((row) => (
              <tr key={row.symbol}>
                <td>{row.group}</td>
                <td>
                  {row.symbol} <small>{prices[row.symbol]?.name}</small>
                </td>
                <td>
                  {row.start.date}
                  {row.sinceListing && <small> 上市日</small>}
                </td>
                <td>{row.end.date}</td>
                <td>{times(row.multiple)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
