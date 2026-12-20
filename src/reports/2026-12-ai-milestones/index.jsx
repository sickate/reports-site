import { useEffect, useMemo, useRef, useState } from 'react';
import usEvents from './us.json';
import cnEvents from './cn.json';
import Market from './Market.jsx';
import './timeline.css';

const EVENTS = [...usEvents, ...cnEvents].sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));
const YEARS = [2022, 2023, 2024, 2025, 2026];
const COLORS = { US: '#66d9ef', CN: '#ffc06d' };
const fmtDate = (date) => date.replaceAll('-', '.');

function datePct(date) {
  const start = Date.parse('2022-11-30T00:00:00Z');
  const end = Date.parse('2026-12-20T00:00:00Z');
  return ((Date.parse(`${date}T00:00:00Z`) - start) / (end - start)) * 100;
}

function scrollBehavior() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

function EventScore() {
  const lanes = [
    { region: 'US', label: '美国', events: usEvents },
    { region: 'CN', label: '中国', events: cnEvents },
  ];
  return <div className="aim-score" role="img" aria-label={`按日期排列的中美 AI 里程碑：美国 ${usEvents.length} 条，中国 ${cnEvents.length} 条；日期从 2022 年 11 月至 2026 年 12 月。`}>
    <div className="aim-score-years" aria-hidden="true">
      {YEARS.filter((year) => year !== 2022).map((year) => <span key={year} style={{ left: `${datePct(`${year}-01-01`)}%` }}>{year}</span>)}
    </div>
    {lanes.map((lane) => <div className={`aim-score-lane aim-${lane.region.toLowerCase()}`} key={lane.region}>
      <span className="aim-score-label">{lane.label}</span><div className="aim-score-track">
        {lane.events.map((event) => <span key={event.id} className="aim-score-tick" style={{ left: `${datePct(event.date)}%` }} />)}
      </div>
      <span className="aim-score-count">{lane.events.length}</span>
    </div>)}
  </div>;
}

export default function AiMilestones() {
  const [year, setYear] = useState(null);
  const [region, setRegion] = useState('ALL');
  const [company, setCompany] = useState('ALL');
  const [kind, setKind] = useState('ALL');
  const [focusedId, setFocusedId] = useState(null);
  const firstResult = useRef(null);
  const focused = EVENTS.find((event) => event.id === focusedId) || null;
  const start = year ? (year === 2022 ? '2022-11-30' : `${year}-01-01`) : '2022-11-30';
  const end = year ? (year === 2026 ? '2026-12-20' : `${year}-12-31`) : '2026-12-20';

  const companies = useMemo(() => [...new Set(EVENTS.map((event) => event.company))].sort((a, b) => a.localeCompare(b, 'zh-CN')), []);
  const types = useMemo(() => [...new Set(EVENTS.map((event) => event.type))].sort((a, b) => a.localeCompare(b, 'zh-CN')), []);
  const events = useMemo(() => EVENTS.filter((event) => event.date >= start && event.date <= end && (region === 'ALL' || event.region === region) && (company === 'ALL' || event.company === company) && (kind === 'ALL' || event.type === kind)), [start, end, region, company, kind]);

  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    if (EVENTS.some((event) => event.id === fromHash)) setFocusedId(fromHash);
  }, []);

  useEffect(() => {
    if (!focusedId) return;
    const event = EVENTS.find((item) => item.id === focusedId);
    if (!event) return;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${focusedId}`);
    requestAnimationFrame(() => document.getElementById(`aim-${focusedId}`)?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' }));
  }, [focusedId]);

  const clearHash = () => window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  const focus = (event) => setFocusedId((current) => {
    if (current === event.id) { clearHash(); return null; }
    return event.id;
  });
  const changeFilter = (setter, value) => { setter(value); setFocusedId(null); clearHash(); };
  const clear = () => { setYear(null); setRegion('ALL'); setCompany('ALL'); setKind('ALL'); setFocusedId(null); clearHash(); firstResult.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }); };
  const chooseYear = (nextYear) => { changeFilter(setYear, nextYear); requestAnimationFrame(() => firstResult.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })); };

  return <div className="aim-report" id="aim-top">
    <header className="aim-hero">
      <div className="aim-hero-inner">
        <div className="aim-hero-copy">
          <div className="aim-kicker"><span>研究档案</span><span className="aim-kicker-line"/>2022.11.30 — 2026.12.20</div>
          <h1>AI 能力里程碑</h1>
          <p>从 ChatGPT 开始，沿时间轴看中美 AI 能做什么、如何验证、何时可用。</p>
        </div>
        <EventScore/>
      </div>
    </header>

    <section className="aim-workspace" aria-label="AI 能力里程碑与市场数据">
      <aside className="aim-market"><Market start={start} end={end} focused={focused}/></aside>
      <section className="aim-timeline-area" aria-label="时间线">
        <nav className="aim-yearbar" aria-label="按年份筛选">
          <span className="aim-year-label">年份</span>
          <button aria-pressed={!year} className={!year ? 'active' : ''} onClick={() => chooseYear(null)}>全部</button>
          {YEARS.map((value) => <button aria-pressed={year === value} key={value} className={year === value ? 'active' : ''} onClick={() => chooseYear(value)}>{value}</button>)}
        </nav>
        <div className="aim-controls">
          <div className="aim-regions" role="group" aria-label="地区">
            {[['ALL', '全部地区'], ['US', '美国'], ['CN', '中国']].map(([value, label]) => <button aria-pressed={region === value} key={value} className={region === value ? 'active' : ''} onClick={() => changeFilter(setRegion, value)}>{label}</button>)}
          </div>
          <label>公司<select value={company} onChange={(event) => changeFilter(setCompany, event.target.value)}><option value="ALL">全部公司</option>{companies.map((value) => <option key={value}>{value}</option>)}</select></label>
          <label>类型<select value={kind} onChange={(event) => changeFilter(setKind, event.target.value)}><option value="ALL">全部类型</option>{types.map((value) => <option key={value}>{value}</option>)}</select></label>
          <div className="aim-result-count" aria-live="polite">{events.length} / {EVENTS.length} 条</div>
          <button className="aim-reset" onClick={clear}>重置</button>
        </div>
        <div className="aim-list-head" ref={firstResult}><span>日期</span><span>里程碑 / 证据</span></div>
        {events.length ? <ol className="aim-list">
          {events.map((event, index) => {
            const yearDivider = index === 0 || events[index - 1].date.slice(0, 4) !== event.date.slice(0, 4);
            return <li key={event.id}>
              {yearDivider && <div className="aim-year-divider"><span>{event.date.slice(0, 4)}</span></div>}
              <article id={`aim-${event.id}`} className={`aim-event ${focusedId === event.id ? 'is-focused' : ''}`} style={{ '--aim-region': COLORS[event.region] }}>
                <div className="aim-date"><a href={`#${event.id}`} onClick={(e) => { e.preventDefault(); focus(event); }}>{fmtDate(event.date)}</a><span className="aim-node" aria-hidden="true"/></div>
                <div className="aim-event-body">
                  <div className="aim-event-meta"><span className="aim-region-name">{event.region === 'US' ? '美国' : '中国'}</span><span>{event.company}</span><span className="aim-tag">{event.type}</span></div>
                  <h2><a href={`#${event.id}`} onClick={(e) => { e.preventDefault(); focus(event); }}>{event.title}</a></h2>
                  <p className="aim-change">{event.change}</p>
                  <p className="aim-status"><b>可用状态</b>{event.status}</p>
                  <p className="aim-evidence"><b>证据与边界</b>{event.evidence}</p>
                  <a className="aim-source" href={event.source} target="_blank" rel="noreferrer">{event.sourceTitle || '原始来源'} <span aria-hidden="true">↗</span></a>
                </div>
              </article>
            </li>;
          })}
        </ol> : <div className="aim-empty"><span>没有符合条件的记录</span><button onClick={clear}>清除筛选条件 →</button></div>}
        <footer className="aim-footnote">共整理 {EVENTS.length} 条里程碑。日期采用公开发布或产品开放日期；研究预览、演示与普遍可用分别标注。请查看每条记录的原始来源及证据边界。</footer>
      </section>
    </section>
  </div>;
}
