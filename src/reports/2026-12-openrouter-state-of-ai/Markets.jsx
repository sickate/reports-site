import { useId, useRef, useState } from 'react';
import data from './data.json';
import './markets.css';

// Brighten the source colors that fall below 4.5:1 against the chart's dark background.
const modelColors = {
  '#475569': '#79879a',
  '#6366f1': '#8184ff',
  '#be185d': '#e4518e',
  '#9333ea': '#a865f4',
  '#0f766e': '#2d9589',
};
const providerNames = {
  'Lowest-priced provider': '价格最低的供应商',
  'Highest-priced provider': '价格最高的供应商',
};
const dollars = (value, digits = 3) => `$${value.toFixed(digits)}`;
const percent = (value) => `${(value * 100).toFixed(2)}%`;
const shortDate = (date) => date.slice(5).replace(/^0/, '').replace('-0', '/').replace('-', '/');

const codingViews = data.figures['IV.6'].views.map(({ series }) => {
  const points = series[0].pts.map(([date, share, [name, color]]) => ({
    date, share, name, color: modelColors[color] ?? color,
  }));
  const byName = new Map();
  for (const { name, color } of points) {
    if (!byName.has(name)) {
      byName.set(name, { name, color, total: 0 });
    }
    byName.get(name).total++;
  }
  return {
    points,
    line: points.map(({ share }, index) => `${index + 0.5},${1 - share}`).join(' '),
    leaders: [...byName.values()].sort((a, b) => b.total - a.total),
  };
});

function handleChartKeys(event, index, size, onChange) {
  const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -1, ArrowDown: 1 };
  if (!Object.hasOwn(offsets, event.key) && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const next = { Home: 0, End: size - 1 }[event.key] ?? index + offsets[event.key];
  onChange(Math.min(size - 1, Math.max(0, next)));
}

export function Coding() {
  const [metric, setMetric] = useState(0);
  const [selected, setSelected] = useState(codingViews[0].points.length - 1);
  const [hovered, setHovered] = useState(null);
  const weeks = useRef([]);
  const { points, line, leaders } = codingViews[metric];
  const activeIndex = hovered ?? selected;
  const active = points[activeIndex];
  const ticks = [1, 0.75, 0.5, 0.25, 0];

  function selectWeek(index, focus = false) {
    setHovered(null);
    setSelected(index);
    if (focus) weeks.current[index]?.focus();
  }

  return (
    <div className="orm-chart">
      <div className="orm-toolbar">
        <div role="group" aria-label="排名指标" className="orm-switch">
          {['Token 用量', '支出'].map((label, index) => (
            <button key={label} type="button" aria-pressed={metric === index}
              style={{ '--orm-accent': index ? '#ff82b7' : '#ac8aff' }}
              onClick={() => { setMetric(index); setHovered(null); }}>
              {label}
            </button>
          ))}
        </div>
        <div className="orm-nav" role="group" aria-label="切换周次">
          <button type="button" aria-label="上一周" disabled={selected === 0}
            onClick={() => selectWeek(selected - 1)}>←</button>
          <span>{selected + 1} / {points.length}</span>
          <button type="button" aria-label="下一周" disabled={selected === points.length - 1}
            onClick={() => selectWeek(selected + 1)}>→</button>
        </div>
      </div>
      <div className="orm-readout" aria-live="polite">
        <span className="orm-muted">{active.date} 当周</span>
        <strong style={{ color: active.color }}>{active.name}</strong>
        <strong>{percent(active.share)}</strong>
      </div>
      <div className="orm-coding" role="group" aria-label="第一名模型的每周份额">
        <div className="orm-coding-axis" aria-hidden="true">
          {ticks.map(tick => <span key={tick} style={{ bottom: `${tick * 100}%` }}>{tick * 100}%</span>)}
        </div>
        <div className="orm-coding-main">
          <div className="orm-coding-grid" aria-hidden="true">
            {ticks.map((tick) => <i key={tick} style={{ bottom: `${tick * 100}%` }} />)}
          </div>
          <svg className="orm-coding-line" aria-hidden="true"
            viewBox={`0 0 ${points.length} 1`} preserveAspectRatio="none">
            <polyline points={line} fill="none" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="orm-coding-weeks" style={{ '--orm-week-count': points.length }}
            onPointerLeave={() => setHovered(null)}>
            {points.map(({ date, share, name, color }, index) => (
              <button key={date} type="button" ref={node => { weeks.current[index] = node; }}
                tabIndex={index === selected ? 0 : -1}
                aria-label={`${date} 当周，${name}，${percent(share)}`}
                aria-pressed={index === selected}
                className={index === activeIndex ? 'orm-week-active' : undefined}
                style={{ '--orm-color': color, '--orm-share': `${share * 100}%` }}
                onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(index); }}
                onClick={() => selectWeek(index)}
                onKeyDown={event => handleChartKeys(event, index, points.length, next => selectWeek(next, true))}>
                <i aria-hidden="true" />
              </button>
            ))}
          </div>
          <div className="orm-coding-dates" aria-hidden="true">
            {[0, 9, 17, 26, 35, 43, 51].map(index => (
              <span key={index} style={{ '--orm-date-x': `${(index + 0.5) / points.length * 100}%` }}>
                {shortDate(points[index].date)}
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="orm-legend-heading">
        <strong>领跑模型</strong><span>{leaders.length} 个模型 · {points.length} 周</span>
      </div>
      <ul className="orm-legend" aria-label="各模型的领先周数">
        {leaders.map(({ name, color, total }) => (
          <li key={name}><i style={{ backgroundColor: color }} aria-hidden="true" />
            <span>{name}</span><b>{total} 周</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

const waterfall = data.figures['V.2'];
const startPrice = waterfall.start[1];
const endPrice = waterfall.end[1];
const waterfallLabels = [
  ['1 月 5 日', '期初价格'],
  ['输入缓存', '输入缓存占比由 28% 升至 85%'],
  ['转向开放权重模型', '开放权重模型用量占比由 34% 升至 75%'],
  ['输入占比提高', '输出 Token 占比由 8.0% 降至 2.4%'],
  ['新模型与模型切换', '采用后继模型，或在同组模型间切换'],
  ['标价变化', '同一模型、同一供应商的标价变化'],
  ['账单价与标价差', '包括缓存写入、长上下文分档、折扣和费用'],
  ['11 月 9 日', '期末价格'],
];
const waterfallRows = [
  { from: 0, to: 1, price: startPrice, kind: 'total' },
  ...waterfall.steps.reduce((rows, [, change]) => {
    const from = rows.at(-1)?.to ?? 1;
    const to = from + change;
    rows.push({ from, to, change, kind: change < 0 ? 'down' : 'up' });
    return rows;
  }, []),
  { from: 0, to: endPrice / startPrice, price: endPrice, kind: 'total' },
].map((row, index) => ({ ...row, name: waterfallLabels[index][0], note: waterfallLabels[index][1] }));

function changePoints(change) {
  return `${change < 0 ? '−' : '+'}${(Math.abs(change) * 100).toFixed(2)}`;
}

export function Waterfall() {
  const [selected, setSelected] = useState(1);
  const row = waterfallRows[selected];

  return (
    <div className="orm-chart">
      <div className="orm-water-axis orm-muted" aria-hidden="true">
        <span>相对期初价格</span>
        <div>{[0, 25, 50, 75, 100].map(tick => <span key={tick}>{tick}%</span>)}</div>
      </div>
      <div className="orm-water-rows" role="group" aria-label="综合价格瀑布图">
        {waterfallRows.map(({ name, from, to, price, change, kind }, index) => (
          <button className={`orm-water-row orm-water-${kind}`} key={name} type="button"
            aria-pressed={selected === index} onClick={() => setSelected(index)}
            aria-label={`${name}，${price ? dollars(price) + '每百万 Token' : changePoints(change) + ' 个百分点'}`}>
            <span className="orm-water-label">{name}</span>
            <span className="orm-water-track" aria-hidden="true">
              {index < waterfallRows.length - 1 && <i className="orm-water-link" style={{ left: `${to * 100}%` }} />}
              <i className="orm-water-bar" style={{
                left: `${Math.min(from, to) * 100}%`,
                width: `${Math.abs(to - from) * 100}%`,
              }} />
            </span>
            <b>{price ? dollars(price) : <>{changePoints(change)} <span className="orm-water-unit">个百分点</span></>}</b>
          </button>
        ))}
      </div>
      <div className="orm-readout orm-water-readout" aria-live="polite">
        <strong>{row.name}</strong><span>{row.note}</span>
        <span className="orm-muted">
          {row.price ? `${dollars(row.price)} / 百万 Token` :
            `${changePoints(row.change)} 个百分点 · ${dollars(startPrice * row.from)} → ${dollars(startPrice * row.to)}`}
        </span>
      </div>
    </div>
  );
}

const providers = data.figures['VI.2'].rows.map(([name, price, , tokens]) => ({
  name: providerNames[name] ?? name, price, tokens,
}));
const maxTokens = Math.max(...providers.map(({ tokens }) => tokens));
const weightedPrice = providers.reduce((sum, { tokens, price }) => sum + tokens * price, 0)
  / providers.reduce((sum, { tokens }) => sum + tokens, 0);
const priceLimits = [0.005, 0.12];
const priceTicks = [0.005, 0.01, 0.02, 0.05, 0.1];
const priceX = (price) => Math.log(price / priceLimits[0]) / Math.log(priceLimits[1] / priceLimits[0]);
const bubbleWidth = 250;

function packBubbles() {
  const result = [];
  const ordered = providers.map((provider, index) => ({ ...provider, index }))
    .sort((a, b) => b.tokens - a.tokens);
  for (const provider of ordered) {
    const x = priceX(provider.price);
    const radius = 3 + 16 * Math.sqrt(provider.tokens / maxTokens);
    let y = 0;
    while (result.some(other =>
      Math.hypot((x - other.x) * bubbleWidth, y - other.y) < radius + other.radius + 3
    )) {
      y = y > 0 ? -y : 4 - y;
    }
    result.push({ ...provider, x, y, radius });
  }
  return result.sort((a, b) => a.index - b.index);
}
const bubbles = packBubbles();
const bubbleHeight = Math.ceil(2 * Math.max(...bubbles.map(({ y, radius }) => Math.abs(y) + radius)) + 24);
const largestProvider = bubbles.findIndex(({ tokens }) => tokens === maxTokens);

export function Providers() {
  const [selected, setSelected] = useState(largestProvider);
  const [hovered, setHovered] = useState(null);
  const dots = useRef([]);
  const selectId = useId();
  const activeIndex = hovered ?? selected;
  const active = bubbles[activeIndex];

  function selectProvider(index, focus = false) {
    setHovered(null);
    setSelected(index);
    if (focus) dots.current[index]?.focus();
  }

  return (
    <div className="orm-chart">
      <div className="orm-toolbar orm-provider-toolbar">
        <div className="orm-provider-key"><i aria-hidden="true" />气泡大小表示 Token 总量</div>
        <div className="orm-provider-select">
          <label htmlFor={selectId}>供应商</label>
          <select id={selectId} value={selected} onChange={event => selectProvider(Number(event.target.value))}>
            {bubbles.map(({ name }, index) => <option key={name} value={index}>{name}</option>)}
          </select>
        </div>
      </div>
      <div className="orm-readout orm-provider-readout" aria-live="polite">
        <strong>{active.name}</strong>
        <span><b>{dollars(active.price, 4)}</b><span className="orm-muted"> / 百万 Token</span></span>
        <span><b>{(active.tokens / 1e9).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</b>
          <span className="orm-muted"> 十亿 Token</span></span>
      </div>
      <div className="orm-bubble-chart" style={{ '--orm-bubble-height': `${bubbleHeight}px` }}>
        <div className="orm-bubble-stage" role="group" aria-label="供应商有效价格与 Token 用量">
          {priceTicks.map(tick => (
            <i className="orm-bubble-grid" key={tick} style={{ left: `${priceX(tick) * 100}%` }} aria-hidden="true" />
          ))}
          <i className="orm-bubble-average" style={{ left: `${priceX(weightedPrice) * 100}%` }} aria-hidden="true" />
          {bubbles.map(({ name, x, y, radius, price, tokens }, index) => (
            <button key={name} type="button" ref={node => { dots.current[index] = node; }}
              className={`orm-bubble${index === activeIndex ? ' orm-bubble-active' : ''}`}
              style={{ left: `${x * 100}%`, top: `calc(50% + ${y}px)`, '--orm-dot-size': `${radius * 2}px` }}
              tabIndex={index === selected ? 0 : -1} aria-pressed={index === selected}
              aria-label={`${name}，每百万 Token ${dollars(price, 4)}，总用量 ${tokens.toLocaleString('zh-CN')} Token`}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(index); }}
              onPointerLeave={() => setHovered(null)}
              onClick={() => selectProvider(index)}
              onKeyDown={event => handleChartKeys(event, index, bubbles.length, next => selectProvider(next, true))} />
          ))}
        </div>
        <div className="orm-bubble-axis" aria-hidden="true">
          {priceTicks.map(tick => (
            <span key={tick} style={{ left: `${priceX(tick) * 100}%` }}>${tick}</span>
          ))}
        </div>
      </div>
      <div className="orm-bubble-footer orm-muted">
        <span>有效价格（美元 / 百万 Token，对数刻度）</span>
        <span className="orm-average-key"><i aria-hidden="true" />按用量加权均价 {dollars(weightedPrice)}</span>
      </div>
    </div>
  );
}
