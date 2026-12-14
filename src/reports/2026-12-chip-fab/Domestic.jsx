import { useState, useRef, useEffect } from 'react';
import { ArrowRight, ArrowUpRight, ChevronRight, ArrowDownUp } from 'lucide-react';
import { categories, companies, asOf, resultsFor, transactions, aralTheme } from './domestic.js';
import { stages } from './catalog.js';
import { LocalBench } from './Capability.jsx';
import { sectorTopics } from './capabilityData.js';
import './domestic.css';

const metrics = [
  ['sales', '营收'],
  ['growth', '营收同比'],
  ['profit', '归母净利润'],
  ['margin', '毛利率'],
];
const years = ['2022', '2023', '2024', '2025', '2025Q3', '2026Q3'];
const periodName = (period) => period.replace('Q3', ' 前三季');
const format = (value, key) =>
  !Number.isFinite(value) ? '—' : value.toFixed(2) + (['growth', 'margin'].includes(key) ? '%' : '');
const activity = ['设计使能', '制造服务', '芯片产品'];

function CompanyFile({ firm, sector, choose, onSector }) {
  const [metric, setMetric] = useState('sales');
  const links = transactions.filter(([from, to]) => [from, to].includes(firm.symbol));
  const rows = years.map((period) => ({ period, ...resultsFor(firm, period) }));
  const max = Math.max(...rows.map((r) => Math.abs(r[metric] || 0)), 0.01);
  const hasRate = ['growth', 'margin'].includes(metric);
  return (
    <article className="cn-file" aria-live="polite">
      <div className="cn-info">
        <div className="cn-title">
          <h3>{firm.name}</h3>
          <small>{firm.symbol}</small>
        </div>
        <div className="cn-tags">
          {firm.sectors.map((c) => (
            <button key={c.id} onClick={() => onSector(c.id, firm.symbol)} aria-pressed={c.id === sector.id}>
              {c.name}
            </button>
          ))}
        </div>
        <strong>{firm.product}</strong>
        <p>{firm.description}</p>
        <p>
          <b>观察指标　</b>
          {firm.watch}
        </p>
        <a target="_blank" rel="noreferrer" href={firm.url}>
          业务资料 <ArrowUpRight size={13} />
        </a>
        <a
          href={'https://www.cninfo.com.cn/new/fulltextSearch?keyWord=' + firm.symbol.slice(3)}
          target="_blank"
          rel="noreferrer"
        >
          查公告 <ArrowUpRight size={13} />
        </a>
      </div>
      <div className="cn-history">
        <div className="cn-tags">
          {metrics.map(([key, label]) => (
            <button key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}>
              {label}
            </button>
          ))}
        </div>
        <small>公司合并口径 · {hasRate ? '%' : '亿元人民币'} · 条长按绝对值</small>
        {rows.map((r) => (
          <div className="cn-row" key={r.period} title={r.date ? '数据记录日期 ' + r.date : '缺少同期数据'}>
            <span>{periodName(r.period)}</span>
            <div>
              <i
                style={{
                  width: (Math.abs(r[metric] || 0) / max) * 100 + '%',
                  background: r[metric] < 0 ? '#f1a880' : undefined,
                }}
              />
            </div>
            <strong>{format(r[metric], metric)}</strong>
          </div>
        ))}
      </div>
      {links.length > 0 && (
        <div className="cn-rel" key={firm.symbol}>
          <h4>已披露的上下游关系 · {links.length}</h4>
          {links.map(([from, to, kind, note, url]) => (
            <div key={from + to}>
              <button onClick={() => choose(from === firm.symbol ? to : from)}>
                {companies[from].name} <ArrowRight size={13} /> {companies[to].name} <small>{kind}</small>
              </button>
              <p>
                {note}{' '}
                <a href={url} target="_blank" rel="noreferrer">
                  原文 ↗
                </a>
              </p>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

export default function Domestic({ params, show, openStage }) {
  const ticker = params.get('stock');
  const requested = Object.hasOwn(companies, ticker) ? companies[ticker] : undefined;
  const sector =
    categories.find(
      (c) => c.id === params.get('cn') && (!requested || c.symbols.includes(requested.symbol)),
    ) ||
    requested?.sectors[0] ||
    categories[0];

  const [period, setPeriod] = useState('2026Q3');
  const [sort, order] = useState({ key: 'sales', direction: -1 });
  const detail = useRef(null);
  const list = sector.symbols
    .map((symbol) => ({ ...companies[symbol], ...resultsFor(companies[symbol], period) }))
    .sort((a, b) => {
      const x = a[sort.key],
        y = b[sort.key];
      if (x == null || y == null) return x == null ? Number(y != null) : -1;
      return sort.direction * (x - y);
    });
  const firm = requested || list[0];
  const growth = list
    .map((c) => c.growth)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const middle = Math.floor(growth.length / 2);
  const median = growth.length ? (growth[middle] + growth[Math.floor((growth.length - 1) / 2)]) / 2 : null;
  useEffect(() => {
    if (requested) detail.current?.scrollIntoView({ block: 'start' });
  }, [requested, sector]);
  function select(id, symbol) {
    show(id, symbol);
    if (symbol === firm.symbol) detail.current?.scrollIntoView({ block: 'start' });
  }
  function choose(symbol) {
    const next = companies[symbol];
    select(sector.symbols.includes(symbol) ? sector.id : next.sectors[0].id, symbol);
  }
  return (
    <section className="cn-panel" aria-label="国产产业链">
      <aside className="cn-index">
        <h2>
          国产链 <small>{Object.keys(companies).length} 家公司</small>
        </h2>
        {activity.map((group) => (
          <section key={group}>
            <h3>{group}</h3>
            {categories
              .filter((c) => c.group === group)
              .map((c) => (
                <button
                  key={c.id}
                  className={c.id === 'osat-midend' ? 'cn-sub' : ''}
                  aria-pressed={sector === c}
                  onClick={() => select(c.id)}
                >
                  {c.id === 'osat-midend' ? '↳ ' : ''}
                  {c.name}
                  <small>{c.symbols.length}</small>
                </button>
              ))}
          </section>
        ))}
        <select value={sector.id} aria-label="选择国产链环节" onChange={(e) => select(e.target.value)}>
          {activity.map((group) => (
            <optgroup key={group} label={group}>
              {categories
                .filter((c) => c.group === group)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} · {c.symbols.length} 家
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </aside>
      <div className="cn-body">
        <header>
          <div>
            <small>
              {sector.group}　/　{sector.symbols.length} 家公司
            </small>
            <h2>{sector.name}</h2>
          </div>
          <select aria-label="对照财报期间" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {[...years].reverse().map((y) => (
              <option key={y} value={y}>
                {periodName(y)}
                {y.length === 4 ? ' 年报' : ''}
              </option>
            ))}
          </select>
        </header>
        <p>{sector.intro}</p>
        <LocalBench title="相关制造技术 · 国内进展" ids={sectorTopics[sector.id]} compact />
        <div className="cn-pulse" aria-label="本环节样本表现">
          <div>
            <small>营收同比中位数</small>
            <strong>{format(median, 'growth')}</strong>
          </div>
          <div>
            <small>可比公司中营收增长</small>
            <strong>
              {growth.length ? growth.filter((v) => v > 0).length + ' / ' + growth.length : '—'}
            </strong>
          </div>
          <div>
            <small>归母净利润为正</small>
            <strong>
              {list.filter((c) => c.profit > 0).length} /{' '}
              {list.filter((c) => Number.isFinite(c.profit)).length}
            </strong>
          </div>
        </div>
        <div className="cn-tags">
          <small>关联工艺示意</small>
          {sector.steps.map((id) => (
            <button key={id} onClick={() => openStage(id)}>
              {stages.find((s) => s.id === id).name}
              <ChevronRight size={12} />
            </button>
          ))}
        </div>
        <details className="cn-cases">
          <summary>沿公开披露查看客户与供应商 · {transactions.length} 条</summary>
          <p>选择任一公司查看档案。箭头从提供产品或服务的企业指向客户。</p>
          {[...new Set(transactions.map((t) => t[0]))].map((from) => {
            const links = transactions.filter((t) => t[0] === from);
            return (
              <div key={from}>
                <button onClick={() => choose(from)}>{companies[from].name}</button>
                <small>{links[0][2]} →</small>
                <span>
                  {links.map(([, to]) => (
                    <button key={to} onClick={() => choose(to)}>
                      {companies[to].name}
                    </button>
                  ))}
                </span>
                <a href={links[0][4]} target="_blank" rel="noreferrer">
                  披露 ↗
                </a>
              </div>
            );
          })}
        </details>
        <div className="cn-table" key={sector.id}>
          <table>
            <caption>{periodName(period)} · 亿元人民币　点击公司查看档案</caption>
            <thead>
              <tr>
                <th>公司</th>
                <th>代表产品与业务</th>
                {metrics.map(([key, label]) => (
                  <th
                    key={key}
                    aria-sort={
                      sort.key === key ? (sort.direction === 1 ? 'ascending' : 'descending') : 'none'
                    }
                  >
                    <button
                      onClick={() => order({ key, direction: sort.key === key ? -sort.direction : -1 })}
                    >
                      {label}
                      {sort.key === key ? sort.direction === 1 ? ' ↑' : ' ↓' : <ArrowDownUp size={12} />}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.symbol} data-active={c.symbol === firm.symbol} onClick={() => choose(c.symbol)}>
                  <th scope="row">
                    <button aria-pressed={c.symbol === firm.symbol}>
                      {c.name}
                      <small>{c.symbol.slice(3)}</small>
                    </button>
                  </th>
                  <td>{c.product}</td>
                  {metrics.map(([key]) => (
                    <td key={key} data-loss={c[key] < 0}>
                      {format(c[key], key)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div ref={detail} className="cn-anchor">
          <button className="cn-back" onClick={() => document.querySelector('.cn-panel')?.scrollIntoView()}>
            ↑ 返回{sector.name}对照
          </button>
          <CompanyFile firm={firm} sector={sector} choose={choose} onSector={select} />
        </div>
        <footer>
          按{' '}
          <a href={aralTheme} target="_blank" rel="noreferrer">
            Aral 半导体制造主题 ↗
          </a>{' '}
          整理，更新至 {asOf}。13 个一级环节及 1
          个中道封装子环节，跨领域企业按证券代码去重。分类和工艺关联不证明供货或国产化比例。箭头从供应商指向客户，历史披露不代表持续订单。
          <p>
            财务数据来自 Aral 收录的上市公司定期报告，使用人民币合并口径，不能视为某类芯片的销售额。前三季为
            1–9 月累计，营收同比按上年同期间计算，缺失显示「—」。
          </p>
        </footer>
      </div>
    </section>
  );
}
