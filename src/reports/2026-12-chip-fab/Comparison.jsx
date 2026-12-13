import { useState } from 'react';
import { verifiedFinancials } from './researchFinance.js';
import { supplies } from './supply.js';
import { links } from './researchData.js';

const groups = {
  lithography: ['ASML', 'Nikon', 'ZEISS', 'TRUMPF'],
  etch: ['Lam Research', 'Applied Materials', '北方华创', '中微公司', 'MKS Instruments', 'Ichor Systems'],
  deposition: [
    'Applied Materials',
    'Lam Research',
    'ASM International',
    '拓荆科技',
    '北方华创',
    'MKS Instruments',
    'Ichor Systems',
  ],
};
const currencies = {
  'USD mn': '百万美元',
  'CNY mn': '百万元人民币',
  'EUR mn': '百万欧元',
  'JPY bn': '十亿日元',
};
const metrics = ['营收', '净利润', '毛利率', '营收同比'];
const fmt = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const years = [2023, 2024, 2025, 2026];
function annual(data, year) {
  return data.rows.find(([period]) => period.replace(/^FY/, '') === String(year));
}
function metricFor(data, year, m) {
  const row = annual(data, year);
  if (m < 3) return row?.[m + 1];
  const prev = annual(data, year - 1)?.[1];
  return prev > 0 && row ? (row[1] / prev - 1) * 100 : null;
}

export default function Comparison({ stage, onPart }) {
  const [metric, set] = useState(0);
  const names = groups[stage.id].filter(
    (name) => verifiedFinancials[name] && stage.parts.some((p) => p.vendors.includes(name)),
  );
  const records = supplies.filter((s) => s.stage === stage.id);
  return (
    <section className="fp-compare">
      <h2>{stage.name} · 产业链公司对照</h2>
      <p>
        按财年结束年份展示集团合并实绩，季度数据与预测已排除。不同币种保留原单位，条形长度仅比较同一公司各年绝对值。缺失项以「—」表示。
      </p>
      <div className="fp-steps">
        {metrics.map((label, i) => (
          <button key={label} aria-pressed={i === metric} onClick={() => set(i)}>
            {label}
          </button>
        ))}
      </div>
      <div className="fp-scroll">
        <table>
          <thead>
            <tr>
              <th>公司 / 业务位置</th>
              <th>单位</th>
              {years.map((y) => (
                <th key={y}>{y}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((name) => {
              const data = verifiedFinancials[name];
              const values = years.map((year) => metricFor(data, year, metric));
              const max = Math.max(1, ...values.map((v) => Math.abs(v || 0)));
              const target =
                stage.parts.find((p) => p.kind === '设备' && p.vendors.includes(name)) ||
                stage.parts.find((p) => p.vendors.includes(name));
              const k = stage.parts.indexOf(target);
              return (
                <tr key={name}>
                  <th scope="row">
                    <button onClick={() => onPart(k, name)}>{name} ↗</button>
                    <small>{stage.parts[k]?.segment}</small>
                  </th>
                  <td>{metric >= 2 ? '%' : currencies[data.unit]}</td>
                  {values.map((v, i) => (
                    <td key={i}>
                      {Number.isFinite(v) ? (
                        <span
                          style={{
                            '--bar': (Math.abs(v) * 100) / max + '%',
                            '--shade': v < 0 ? '#733e37' : '#1a4b50',
                          }}
                        >
                          {fmt.format(v)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <details>
        <summary>财报来源与口径</summary>
        {names.map((name) => {
          const data = verifiedFinancials[name];
          const sources = [...(data.sourceIds || []).map((id) => links[id]), ...(data.sources || [])];
          return (
            <p key={name}>
              <b>{name}</b>　{data.note}{' '}
              {sources.map(([label, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {label} ↗　
                </a>
              ))}
            </p>
          );
        })}
      </details>
      <h3>设备与供应商披露</h3>
      <div className="fp-relations">
        {records.map((r) => (
          <div className="fp-edge" key={r.note + r.to}>
            <button onClick={() => onPart(stage.parts.findIndex((p) => p.name === r.part))}>
              {r.from} · {r.to}　{r.part} ↗
            </button>
            <p>{r.note}</p>
            <a href={r.url} target="_blank" rel="noreferrer">
              查看原文 ↗
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
