import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Factory, FlaskConical } from 'lucide-react';
import {
  contextMarket,
  exactMarketSegments,
  links,
  marketGroupBySegment,
  publishedMarkets,
  stageResearch,
} from './researchData.js';
import { financeFor } from './finance.js';
import { machines as stages } from './atlas.js';
import './research.css';

let datasetPromise;

async function readJsonLines(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`无法读取 ${path}`);
  return (await response.text())
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

function loadDatasets() {
  datasetPromise ??= Promise.allSettled([
    readJsonLines(links.market[1]),
    readJsonLines(links.finance[1]),
  ]).then(([markets, financials]) => ({
    markets: new Map((markets.value ?? []).map((entry) => [entry.subsegmentSlug, entry])),
    financials: financials.value ?? [],
    incomplete: [markets, financials].some((result) => result.status === 'rejected'),
  }));
  return datasetPromise;
}

const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
const value = (n) => (Number.isFinite(n) ? number.format(n) : '—');
const change = (n) => `${n > 0 ? '+' : ''}${value(n)}%`;

function SourceLinks({ ids = [], extras = [] }) {
  const items = [...ids.map((id) => links[id]).filter(Boolean), ...extras];
  const unique = [...new Map(items.map((item) => [item[1], item])).values()];
  if (!unique.length) return null;
  return (
    <ul className="cfr-sources" aria-label="来源">
      {unique.map(([label, url]) => (
        <li key={url}>
          <a href={url} target="_blank" rel="noreferrer">
            {label}
            <ArrowUpRight size={12} aria-hidden="true" />
          </a>
        </li>
      ))}
    </ul>
  );
}

function Market({ stage, part, record, loading }) {
  const context = contextMarket(stage, part);
  const published = publishedMarkets[part.segment];
  const showContext = context !== published;
  const exact = exactMarketSegments.has(part.segment);
  const market = record?.market;
  const periods = [
    ['2024', market?.v2024],
    ['2025', market?.v2025],
  ].filter(([, n]) => Number.isFinite(n));
  const growth =
    market?.v2024 > 0 && Number.isFinite(market.v2025) ? (market.v2025 / market.v2024 - 1) * 100 : null;
  const detail =
    record?.snapshot?.metrics?.find((metric) => metric.key === 'market-size')?.note ?? market?.note;
  const publicSources = (record?.sources ?? [])
    .filter((source) => /^https?:\/\//.test(source))
    .slice(0, 5)
    .map((source) => [new URL(source).hostname.replace(/^www\./, ''), source]);
  const hasMarket = published || periods.length > 0;

  return (
    <section className={`cfr-market${showContext ? '' : ' cfr-market-single'}`} aria-label="市场规模与历史">
      <div className="cfr-market-panel">
        <h3>{published?.label ?? (exact ? '细分市场规模' : '相关市场规模')}</h3>
        {hasMarket ? (
          <>
            {published ? (
              <p className="cfr-market-scope">SEMI 数据</p>
            ) : (
              <p className="cfr-market-scope">
                {record.subsegmentName} · {market.basis === 'A' ? '站内统计口径' : '站内研究估算'}
              </p>
            )}
            <MarketNumbers
              periods={published?.periods ?? periods}
              growth={published ? published.growth : growth}
            />
            <p>{published?.detail ?? detail}</p>
            {!exact && <p>数值覆盖上述相关市场。该细分项的独立销售额暂缺。</p>}
          </>
        ) : (
          <p>{loading ? '正在读取站内市场数据。' : `${part.segment}暂无可核验的独立市场规模与增长序列。`}</p>
        )}
      </div>
      {showContext && (
        <div className="cfr-market-panel">
          <h3>行业参照</h3>
          <p className="cfr-market-scope">{context.label}</p>
          <MarketNumbers periods={context.periods} growth={context.growth} />
          <p>{context.detail}</p>
        </div>
      )}
      <SourceLinks
        ids={[...(published?.sources ?? []), ...context.sources, ...(record && !published ? ['market'] : [])]}
        extras={published ? [] : publicSources}
      />
    </section>
  );
}

function MarketNumbers({ periods, growth }) {
  return (
    <dl className="cfr-numbers">
      {periods.map(([period, n]) => (
        <div key={period}>
          <dt>{period}</dt>
          <dd>
            {value(n * 10)} <small>亿美元</small>
          </dd>
        </div>
      ))}
      {Number.isFinite(growth) && (
        <div>
          <dt>{periods.filter(([year]) => !year.includes('预测')).at(-1)?.[0]} 同比</dt>
          <dd>{change(growth)}</dd>
        </div>
      )}
    </dl>
  );
}

const unitLabels = {
  'RMB 100mn': '亿元人民币',
  'RMB mn': '百万元人民币',
  'KRW mn': '百万韩元',
  'USD bn': '十亿美元',
  'RMB bn': '十亿元人民币',
  'TWD bn': '十亿新台币',
  'USD mn': '百万美元',
  'EUR mn': '百万欧元',
  'CNY mn': '百万元人民币',
  'JPY mn': '百万日元',
  'JPY bn': '十亿日元',
  'CNY bn': '十亿元人民币',
  'TWD mn': '百万新台币',
  'KRW bn': '十亿韩元',
};

function annualChange(rows, index) {
  const [year, sales] = rows[index];
  const [previous, base] = rows[index - 1] ?? [];
  const yearNumber = (label) => (/^(?:FY)?\d{4}$/.test(label) ? Number(label.replace('FY', '')) : NaN);
  return yearNumber(year) - yearNumber(previous) === 1 && base > 0 && Number.isFinite(sales)
    ? change((sales / base - 1) * 100)
    : '—';
}

function Financials({ finance }) {
  const maximum = Math.max(1, ...finance.rows.map(([, revenue]) => revenue ?? 0));
  return (
    <>
      <div className="cfr-table-wrap">
        <table className="cfr-table">
          <caption>合并财务数据 · {unitLabels[finance.unit] ?? finance.unit}</caption>
          <thead>
            <tr>
              <th scope="col">报告期</th>
              <th scope="col">营收</th>
              <th scope="col">营收同比</th>
              <th scope="col">净利润</th>
              <th scope="col">毛利率</th>
            </tr>
          </thead>
          <tbody>
            {finance.rows.map(([period, revenue, profit, margin, approximate], index) => (
              <tr key={period}>
                <th scope="row">{period}</th>
                <td>
                  <span
                    className="cfr-revenue"
                    style={{ '--cfr-bar': `${(Math.max(0, revenue ?? 0) / maximum) * 100}%` }}
                  >
                    {value(revenue)}
                  </span>
                </td>
                <td>{annualChange(finance.rows, index)}</td>
                <td>
                  {approximate && Number.isFinite(profit) ? '约 ' : ''}
                  {value(profit)}
                </td>
                <td>{Number.isFinite(margin) ? `${value(margin)}%` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {finance.note && <p>{finance.note}</p>}
      <SourceLinks ids={finance.sourceIds} extras={finance.sources} />
    </>
  );
}

function Company({ company, onCompany, data }) {
  const finance = financeFor(company, data?.financials ?? []);
  return (
    <section className="cfr-company" aria-label={`${company}公司财务`}>
      <button type="button" className="cfr-back" onClick={() => onCompany('')}>
        <ArrowLeft size={15} aria-hidden="true" /> 返回市场研究
      </button>
      <h3>
        {company}
        {finance?.ticker && <span className="cfr-ticker">{finance.ticker}</span>}
      </h3>
      {finance ? (
        <Financials finance={finance} />
      ) : (
        <>
          <p>{data ? '目前未收录可核验的年度实绩。' : '正在读取站内财务数据。'}</p>
          <SourceLinks ids={['finance']} />
        </>
      )}
      <p>目录涉及的产品与设备</p>
      <div className="cfr-products">
        {stages.flatMap((s) =>
          s.parts.flatMap((p, k) =>
            p.vendors.includes(company)
              ? [
                  <a key={s.id + k} href={`?step=${s.id}&part=${k + 1}`}>
                    {s.name} · {p.name} ↗
                  </a>,
                ]
              : [],
          ),
        )}
      </div>
    </section>
  );
}

const fieldLabels = ['竞争格局', '国产进展', '近期变化'];

export default function Research({ stage, part, company, onCompany }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let active = true;
    loadDatasets().then((datasets) => {
      if (active) setData(datasets);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!part)
    return (
      <section className="cfr">
        <p>选择设备组件后查看细分市场与公司财务。</p>
      </section>
    );

  const marketGroup = marketGroupBySegment[part.segment];
  const record = data?.markets.get(marketGroup);
  const details = record?.research?.sections ?? [];
  const sources = ['upstream', 'china'];
  if (stage.id === 'deposition') sources.push('piotechHalf');
  if (stage.id === 'coat') sources.push('dinglong');
  if (stage.id === 'lithography') sources.push('asml', 'asmlQuarter');
  if (stage.id === 'inspect') sources.push('kla');
  if (stage.id === 'package') sources.push('semiMaterials');
  if (['silicon', 'crystal', 'wafer'].includes(stage.id)) sources.push('semiWafer', 'semiWaferQuarter');

  return (
    <section className="cfr" aria-label="细分市场与公司研究">
      <header className="cfr-header">
        <span className="cfr-kicker">
          <Factory size={16} aria-hidden="true" />
          {stage.name} / {part.name}
        </span>
        <h2>{part.segment}</h2>
        <p>{part.role}</p>
      </header>
      {company ? (
        <Company company={company} onCompany={onCompany} data={data} />
      ) : (
        <>
          <Market stage={stage} part={part} record={record} loading={!data} />
          <h3>{stage.name} · 工序观察</h3>
          <div className="cfr-findings">
            {stageResearch[stage.id]?.map((finding, index) => (
              <section key={fieldLabels[index]}>
                <h3>{fieldLabels[index]}</h3>
                <p>{finding}</p>
              </section>
            ))}
          </div>
          <SourceLinks ids={sources} />
          {part.vendors.length > 0 && (
            <section className="cfr-vendors">
              <h3>
                <FlaskConical size={17} aria-hidden="true" />
                代表企业
              </h3>
              <p>
                有财报标记的公司可查看已收录的实绩。企业名单覆盖供应商与制造候选，具体设备供货和认证需结合公开披露核实。
              </p>
              <ul>
                {part.vendors.map((name) => (
                  <li key={name}>
                    <button type="button" onClick={() => onCompany(name)}>
                      {name}
                      {data && <small>{financeFor(name, data.financials) ? '有财报' : '产品目录'}</small>}
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {details.length > 0 && (
            <details className="cfr-more">
              <summary>{record.subsegmentName} · 延伸阅读</summary>
              {details.map((section) => (
                <section key={section.key}>
                  <h3>{section.title}</h3>
                  {[section.content].flat().map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </section>
              ))}
              <SourceLinks ids={['upstream', 'market']} />
            </details>
          )}
        </>
      )}
      {data?.incomplete && (
        <p className="cfr-status" role="status">
          部分站内研究数据加载失败，当前显示可读取的数据。
        </p>
      )}
    </section>
  );
}
