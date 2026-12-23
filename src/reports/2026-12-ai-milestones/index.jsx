import { useEffect, useMemo, useRef, useState } from "react";
import usEvents from "./us.json";
import cnEvents from "./cn.json";
import arr from "./arr.json";
import policy from "./policy.json";
import historicalReturns from "./historical-returns.json";
import Market from "./Market.jsx";
import Brush from "./Brush.jsx";
import Findings from "./Findings.jsx";
import ChainBars from "./ChainBars.jsx";
import EventImpact from "./EventImpact.jsx";
import {
  insights as computeInsights,
  policyEvents,
  POLICY_KINDS,
  POLICY_REGIONS,
} from "./insights.js";
import { REGION as COLORS } from "./kit.jsx";
import "./timeline.css";
import "./insights.css";

const ALL_EVENTS = [...usEvents, ...cnEvents].sort(
  (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title),
);
const ALL_POLICY = policyEvents(policy).sort((a, b) =>
  a.date.localeCompare(b.date),
);
const YEARS = [2022, 2023, 2024, 2025, 2026];
const MIN_DATE = "2022-11-30";
const MAX_DATE = "2026-12-20";
// Latest date any of the page's data reaches; the default "as of" for every insight.
const DATA_LATEST = [
  ...ALL_EVENTS.map((event) => event.date),
  ...ALL_POLICY.map((event) => event.date),
  ...arr.map((item) => item.date),
  ...Object.values(historicalReturns).map((series) => series.data.at(-1)[0]),
].reduce((latest, date) => (date > latest ? date : latest), MIN_DATE);
const fmtDate = (date) => date.replaceAll("-", ".");

/** ?asOf=YYYY-MM-DD replays the page as of an earlier date (video frames). */
function readAsOf() {
  if (typeof window === "undefined") return DATA_LATEST;
  const wanted = new URLSearchParams(window.location.search).get("asOf");
  return /^\d{4}-\d{2}-\d{2}$/.test(wanted || "") &&
    Number.isFinite(Date.parse(`${wanted}T00:00:00Z`)) &&
    wanted >= MIN_DATE &&
    wanted <= DATA_LATEST
    ? wanted
    : DATA_LATEST;
}

function useCompact(query = "(max-width: 640px)") {
  const [compact, setCompact] = useState(
    () =>
      typeof window !== "undefined" &&
      (window.matchMedia?.(query).matches ?? false),
  );
  useEffect(() => {
    const list = window.matchMedia?.(query);
    if (!list) return undefined;
    const onChange = () => setCompact(list.matches);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, [query]);
  return compact;
}

function scrollBehavior() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function AppDisclosure({ issuer, asOf }) {
  const rows = arr
    .filter((item) => item.company === issuer && item.date <= asOf)
    .sort(
      (a, b) =>
        a.periodStart.localeCompare(b.periodStart) ||
        a.periodEnd.localeCompare(b.periodEnd) ||
        a.date.localeCompare(b.date),
    );
  return (
    <details className="aim-arr-details">
      <summary>
        {issuer} ARR 披露明细 <span>({rows.length} 条 · 单位：十亿美元)</span>
      </summary>
      <div className="aim-arr-table-wrap">
        <table className="aim-arr-table">
          <thead>
            <tr>
              <th>披露日期</th>
              <th>口径日期</th>
              <th>ARR</th>
              <th>性质与说明</th>
              <th>来源</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item, index) => (
              <tr key={`${item.date}-${item.periodStart}-${index}`}>
                <td>{item.date}</td>
                <td>
                  {item.asOf}
                  <small>
                    {item.periodStart === item.periodEnd
                      ? item.periodStart
                      : `${item.periodStart} — ${item.periodEnd}`}
                  </small>
                </td>
                <td className="aim-arr-number">
                  {item.qualifier}
                  {item.value}B
                </td>
                <td>
                  <span className={`aim-arr-kind ${item.kind}`}>
                    {item.kind === "official" ? "公司披露" : "媒体报道"}
                  </span>
                  <small>{item.metric}</small>
                  <small>{item.note}</small>
                </td>
                <td>
                  <a href={item.source} target="_blank" rel="noreferrer">
                    {item.sourceTitle || "原始来源"} ↗
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function PolicyList({ items }) {
  const [kind, setKind] = useState("ALL");
  const [region, setRegion] = useState("ALL");
  const kinds = [...new Set(items.map((item) => item.kind))];
  const regions = [...new Set(items.map((item) => item.region))];
  const shown = items.filter(
    (item) =>
      (kind === "ALL" || item.kind === kind) &&
      (region === "ALL" || item.region === region),
  );
  return (
    <section className="aim-policy" aria-labelledby="aim-policy-title">
      <div className="aim-timeline-heading">
        <div>
          <span className="aim-section-kicker">
            政策档案 · {shown.length} / {items.length}
          </span>
          <h2 id="aim-policy-title">出口管制与访问限制</h2>
        </div>
      </div>
      <div className="aim-controls">
        <div className="aim-regions" role="group" aria-label="政策地区">
          {[["ALL", "全部"], ...regions.map((r) => [r, POLICY_REGIONS[r] || r])].map(
            ([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={region === value}
                className={region === value ? "active" : ""}
                onClick={() => setRegion(value)}
              >
                {label}
              </button>
            ),
          )}
        </div>
        <label>
          类别
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="ALL">全部类别</option>
            {kinds.map((value) => (
              <option key={value} value={value}>
                {POLICY_KINDS[value] || value}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="aim-policy-list">
        {shown.map((item) => (
          <li key={item.id} id={`aim-${item.id}`} className="aim-policy-item">
            <p className="aim-policy-meta">
              <time dateTime={item.date}>{fmtDate(item.date)}</time>
              <span>{POLICY_REGIONS[item.region] || item.region}</span>
              <span>{item.actor}</span>
              <span className="aim-tag">{POLICY_KINDS[item.kind] || item.kind}</span>
            </p>
            <h3>{item.title}</h3>
            <p>{item.summary}</p>
            {item.effect && <p className="aim-policy-effect">影响：{item.effect}</p>}
            <a className="aim-source" href={item.source} target="_blank" rel="noreferrer">
              {item.sourceTitle || item.sourcePublisher || "原始来源"} ↗
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function AiMilestones() {
  const asOf = useMemo(readAsOf, []);
  const EVENTS = useMemo(
    () => ALL_EVENTS.filter((event) => event.date <= asOf),
    [asOf],
  );
  const POLICY = useMemo(
    () => ALL_POLICY.filter((event) => event.date <= asOf),
    [asOf],
  );
  const found = useMemo(
    () =>
      computeInsights(
        { us: usEvents, cn: cnEvents, arr, returns: historicalReturns, policy },
        asOf,
      ),
    [asOf],
  );
  const rangeEnd = asOf < MAX_DATE ? asOf : MAX_DATE;
  const compact = useCompact();
  const [year, setYear] = useState(null);
  const [range, setRange] = useState({ start: MIN_DATE, end: rangeEnd });
  const [issuer, setIssuer] = useState("ALL");
  const [region, setRegion] = useState("ALL");
  const [company, setCompany] = useState("ALL");
  const [kind, setKind] = useState("ALL");
  const [focusedId, setFocusedId] = useState(null);
  const focusDestination = useRef("row");
  const firstResult = useRef(null);
  const marketRef = useRef(null);
  const focused =
    [...EVENTS, ...POLICY].find((event) => event.id === focusedId) || null;
  // Event list is grouped by year; only the latest year starts open.
  const latestYear = EVENTS.at(-1)?.date.slice(0, 4);
  const [openYears, setOpenYears] = useState(() => {
    const hash = typeof window === "undefined" ? "" : window.location.hash;
    const fromHash = ALL_EVENTS.find((event) => event.id === hash.slice(1));
    return new Set([latestYear, fromHash?.date.slice(0, 4)].filter(Boolean));
  });
  const setYearOpen = (value, open) =>
    setOpenYears((current) => {
      if (current.has(value) === open) return current;
      const next = new Set(current);
      if (open) next.add(value);
      else next.delete(value);
      return next;
    });
  const { start, end } = range;

  const companies = useMemo(
    () =>
      [...new Set(EVENTS.map((event) => event.company))].sort((a, b) =>
        a.localeCompare(b, "zh-CN"),
      ),
    [],
  );
  const types = useMemo(
    () =>
      [...new Set(EVENTS.map((event) => event.type))].sort((a, b) =>
        a.localeCompare(b, "zh-CN"),
      ),
    [],
  );
  const events = useMemo(
    () =>
      EVENTS.filter(
        (event) =>
          event.date >= start &&
          event.date <= end &&
          (region === "ALL" || event.region === region) &&
          (company === "ALL" || event.company === company) &&
          (kind === "ALL" || event.type === kind),
      ),
    [start, end, region, company, kind],
  );

  useEffect(() => {
    const fromHash = window.location.hash.slice(1);
    if ([...EVENTS, ...POLICY].some((event) => event.id === fromHash))
      setFocusedId(fromHash);
  }, []);

  useEffect(() => {
    if (!focusedId) return;
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}#${focusedId}`,
    );
    if (focusDestination.current === "axis") return;
    const destination =
      focusDestination.current === "chart"
        ? marketRef.current
        : document.getElementById(`aim-${focusedId}`);
    requestAnimationFrame(() =>
      destination?.scrollIntoView({
        behavior: scrollBehavior(),
        block: "start",
      }),
    );
  }, [focusedId]);

  const clearHash = () =>
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  const focusEvent = (event, destination) => {
    focusDestination.current = destination;
    if (!event.policy) setYearOpen(event.date.slice(0, 4), true);
    if (focusedId === event.id) {
      if (destination === "axis") return;
      const node =
        destination === "chart"
          ? marketRef.current
          : document.getElementById(`aim-${event.id}`);
      requestAnimationFrame(() =>
        node?.scrollIntoView({ behavior: scrollBehavior(), block: "start" }),
      );
      return;
    }
    setFocusedId(event.id);
  };
  const focusFromChart = (event) => {
    if (event.policy) return focusEvent(event, "row");
    if (region !== "ALL" && region !== event.region) setRegion("ALL");
    if (company !== "ALL" && company !== event.company) setCompany("ALL");
    if (kind !== "ALL" && kind !== event.type) setKind("ALL");
    focusEvent(event, "row");
  };
  const focusFromTable = (event) => focusEvent(event, "chart");
  const changeFilter = (setter, value) => {
    setter(value);
    setFocusedId(null);
    clearHash();
  };
  const clear = () => {
    setYear(null);
    setRange({ start: MIN_DATE, end: rangeEnd });
    setRegion("ALL");
    setCompany("ALL");
    setKind("ALL");
    setFocusedId(null);
    clearHash();
    firstResult.current?.scrollIntoView({
      behavior: scrollBehavior(),
      block: "start",
    });
  };
  const chooseYear = (nextYear) => {
    setYear(nextYear);
    const next = nextYear
      ? {
          start: nextYear === 2022 ? MIN_DATE : `${nextYear}-01-01`,
          end: nextYear === 2026 ? rangeEnd : `${nextYear}-12-31`,
        }
      : { start: MIN_DATE, end: rangeEnd };
    setRange(next);
    if (focused && (focused.date < next.start || focused.date > next.end)) {
      setFocusedId(null);
      clearHash();
    }
  };
  const changeRange = (nextStart, nextEnd) => {
    setYear(null);
    setRange({ start: nextStart, end: nextEnd });
    if (focused && (focused.date < nextStart || focused.date > nextEnd)) {
      setFocusedId(null);
      clearHash();
    }
  };
  const chartEvents = EVENTS.filter(
    (event) =>
      event.date >= start &&
      event.date <= end &&
      (issuer === "ALL"
        ? event.company === "OpenAI" || event.company === "Anthropic"
        : event.company === issuer),
  );
  const axisEvents = [
    ...events,
    ...POLICY.filter((event) => event.date >= start && event.date <= end),
  ];
  const fullRange = start === MIN_DATE && end === rangeEnd;
  const yearGroups = [...new Set(events.map((event) => event.date.slice(0, 4)))]
    .sort((a, b) => b.localeCompare(a))
    .map((value) => ({
      year: value,
      rows: events.filter((event) => event.date.startsWith(value)),
    }));

  return (
    <div className="aim-report" id="aim-top">
      <header className="aim-masthead">
        <div className="aim-kicker">
          研究档案 <span aria-hidden="true">/</span> 2022.11.30 — {fmtDate(asOf)}
          {asOf !== DATA_LATEST && (
            <span className="aim-asof-note">回放：截至 {asOf}</span>
          )}
        </div>
        <div className="aim-masthead-line">
          <h1>AI 能力里程碑</h1>
          <p>
            能力突破、两家头部实验室的收入，以及芯片产业链行情，放在同一条时间线上看。
          </p>
        </div>
      </header>

      <p className="aim-insight-intro">
        以下结论由页面数据在打开时实时计算（截至 {asOf}）：Anthropic
        与 OpenAI 的年化收入谁先谁后、各自涨得多快；ChatGPT
        发布以来产业链哪一段涨得最多；单次模型发布对半导体指数有没有稳定影响。
      </p>
      <Findings insights={found} />
      <ChainBars chain={found.chain} asOf={asOf} />
      <EventImpact impact={found.impact} asOf={asOf} follow={found.follow} />

      <section className="aim-dashboard" aria-labelledby="aim-evidence-title">
        <h2 className="aim-evidence-title" id="aim-evidence-title">
          证据：收入披露、行情与事件逐条对照
        </h2>
        <div className="aim-dashboard-controls">
          <div className="aim-issuers" role="group" aria-label="选择 ARR 公司">
            {[
              ["ALL", "双方"],
              ["OpenAI", "OpenAI"],
              ["Anthropic", "Anthropic"],
            ].map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={issuer === value ? "active" : ""}
                aria-pressed={issuer === value}
                onClick={() => setIssuer(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <nav className="aim-yearbar" aria-label="按年份选择区间">
            <button
              aria-pressed={fullRange}
              className={fullRange ? "active" : ""}
              onClick={() => chooseYear(null)}
            >
              全部
            </button>
            {YEARS.map((value) => (
              <button
                aria-pressed={year === value}
                key={value}
                className={year === value ? "active" : ""}
                onClick={() => chooseYear(value)}
              >
                {value}
              </button>
            ))}
          </nav>
          <output
            className="aim-window-range"
            data-testid="window-range"
            aria-live="polite"
          >
            {start} — {end}
          </output>
        </div>
        <div className="aim-market" ref={marketRef}>
          <Market
            start={start}
            end={end}
            issuer={issuer}
            events={chartEvents}
            axisEvents={axisEvents}
            onAxisFocus={(event) => focusEvent(event, "axis")}
            focused={focused}
            onFocus={focusFromChart}
            asOf={asOf}
          >
            <Brush
              start={start}
              end={end}
              onChange={changeRange}
              events={EVENTS}
            />
            <p className="aim-brush-help">
              拖动下方滑窗的把手或选区可同步调整主图和能力事件轴，按方向键微调。
            </p>
          </Market>
        </div>
        <p className="aim-market-note">
          市场数据用于同期对照，不表示因果关系。2025.01.20
          为美国市场休市日；当天仍可查看 DeepSeek-R1 的发布，股票行情不补造。
        </p>
      </section>

      <section className="aim-timeline-area" aria-label="AI 能力里程碑事件">
        <div className="aim-timeline-heading" ref={firstResult}>
          <div>
            <span className="aim-section-kicker">
              事件档案 · {events.length} / {EVENTS.length}
            </span>
            <h2>能力与证据</h2>
          </div>
          <p>选择图表标记可定位记录；选择记录可返回图表查看日期位置。</p>
        </div>
        <div className="aim-controls">
          <div className="aim-regions" role="group" aria-label="地区">
            {[
              ["ALL", "全部地区"],
              ["US", "美国"],
              ["CN", "中国"],
            ].map(([value, label]) => (
              <button
                aria-pressed={region === value}
                key={value}
                className={region === value ? "active" : ""}
                onClick={() => changeFilter(setRegion, value)}
              >
                {label}
              </button>
            ))}
          </div>
          <label>
            公司
            <select
              value={company}
              onChange={(event) => changeFilter(setCompany, event.target.value)}
            >
              <option value="ALL">全部公司</option>
              {companies.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            类型
            <select
              value={kind}
              onChange={(event) => changeFilter(setKind, event.target.value)}
            >
              <option value="ALL">全部类型</option>
              {types.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <span className="aim-result-count" aria-live="polite">
            {events.length} 条记录
          </span>
          <button className="aim-reset" onClick={clear}>
            重置
          </button>
        </div>
        {events.length ? (
          <div className="aim-table-wrap">
            {yearGroups.map(({ year: groupYear, rows }) => (
              <details
                key={groupYear}
                className="aim-year-group"
                open={openYears.has(groupYear)}
                onToggle={(event) =>
                  setYearOpen(groupYear, event.currentTarget.open)
                }
              >
                <summary>
                  <b>{groupYear}</b>
                  <span>{rows.length} 条</span>
                  <span className="aim-year-preview">
                    {rows
                      .slice(-3)
                      .map((event) => event.title)
                      .join(" · ")}
                  </span>
                </summary>
                <table className={`aim-event-table${compact ? " is-compact" : ""}`}>
                  <thead>
                    <tr>
                      <th>日期</th>
                      <th>地区 / 公司 / 类型</th>
                      <th>里程碑与能力变化</th>
                      <th>证据与状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((event) => {
                      const evidence = (
                        <>
                          <p>
                            <b>可用状态</b>
                            {event.status}
                          </p>
                          <p>
                            <b>证据与边界</b>
                            {event.evidence}
                          </p>
                        </>
                      );
                      return (
                        <tr
                          id={`aim-${event.id}`}
                          key={event.id}
                          className={`aim-event ${focusedId === event.id ? "is-focused" : ""}`}
                          style={{ "--aim-region": COLORS[event.region] }}
                        >
                          <td className="aim-date">
                            <button
                              type="button"
                              onClick={() => focusFromTable(event)}
                            >
                              {fmtDate(event.date)}
                            </button>
                          </td>
                          <td className="aim-event-meta">
                            <span className="aim-region-name">
                              {event.region === "US" ? "美国" : "中国"}
                            </span>
                            <span>{event.company}</span>
                            <span className="aim-tag">{event.type}</span>
                          </td>
                          <td className="aim-event-main">
                            <button
                              className="aim-event-title"
                              type="button"
                              onClick={() => focusFromTable(event)}
                            >
                              {event.title}
                            </button>
                            <p className="aim-change">{event.change}</p>
                          </td>
                          <td className="aim-event-evidence">
                            {compact ? (
                              <details className="aim-evidence-more">
                                <summary>证据与状态</summary>
                                {evidence}
                              </details>
                            ) : (
                              evidence
                            )}
                            <a
                              className="aim-source"
                              href={event.source}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {event.sourceTitle || "原始来源"} ↗
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </details>
            ))}
          </div>
        ) : (
          <div className="aim-empty">
            <span>没有符合条件的记录</span>
            <button onClick={clear}>清除筛选条件 →</button>
          </div>
        )}
        <footer className="aim-footnote">
          共整理 {EVENTS.length}{" "}
          条里程碑。日期采用公开发布或产品开放日期；研究预览、演示与普遍可用分别标注。请查看每条记录的原始来源及证据边界。
        </footer>
      </section>

      {POLICY.length > 0 && <PolicyList items={POLICY} />}

      <section className="aim-notes" aria-labelledby="aim-notes-title">
        <h2 id="aim-notes-title">ARR 披露明细与口径</h2>
        <p>
          年化收入运行率（ARR）通常按最近一个月收入乘以 12
          估算，含用量收入，并非全年营收。公司披露与媒体报道分别标注；带「&gt;」「约」的数字为下限或约数。
        </p>
        <AppDisclosure issuer="OpenAI" asOf={asOf} />
        <AppDisclosure issuer="Anthropic" asOf={asOf} />
      </section>
    </div>
  );
}
