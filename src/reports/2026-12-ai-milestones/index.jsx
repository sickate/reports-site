import { useEffect, useMemo, useRef, useState } from "react";
import usEvents from "./us.json";
import cnEvents from "./cn.json";
import arr from "./arr.json";
import Market from "./Market.jsx";
import Brush from "./Brush.jsx";
import "./timeline.css";

const EVENTS = [...usEvents, ...cnEvents].sort(
  (a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title),
);
const YEARS = [2022, 2023, 2024, 2025, 2026];
const COLORS = { US: "#66d9ef", CN: "#ffc06d" };
const MIN_DATE = "2022-11-30";
const MAX_DATE = "2026-12-20";
const fmtDate = (date) => date.replaceAll("-", ".");

function scrollBehavior() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";
}

function AppDisclosure({ issuer }) {
  const rows = arr
    .filter((item) => item.company === issuer)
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

export default function AiMilestones() {
  const [year, setYear] = useState(null);
  const [range, setRange] = useState({ start: MIN_DATE, end: MAX_DATE });
  const [issuer, setIssuer] = useState("OpenAI");
  const [region, setRegion] = useState("ALL");
  const [company, setCompany] = useState("ALL");
  const [kind, setKind] = useState("ALL");
  const [focusedId, setFocusedId] = useState(null);
  const focusDestination = useRef("row");
  const firstResult = useRef(null);
  const marketRef = useRef(null);
  const focused = EVENTS.find((event) => event.id === focusedId) || null;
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
    if (EVENTS.some((event) => event.id === fromHash)) setFocusedId(fromHash);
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
    setRange({ start: MIN_DATE, end: MAX_DATE });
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
          end: nextYear === 2026 ? MAX_DATE : `${nextYear}-12-31`,
        }
      : { start: MIN_DATE, end: MAX_DATE };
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
      event.date >= start && event.date <= end && event.company === issuer,
  );
  const fullRange = start === MIN_DATE && end === MAX_DATE;

  return (
    <div className="aim-report" id="aim-top">
      <header className="aim-masthead">
        <div className="aim-kicker">
          研究档案 <span aria-hidden="true">/</span> 2022.11.30 — 2026.12.20
        </div>
        <div className="aim-masthead-line">
          <h1>AI 能力里程碑</h1>
          <p>
            按日期追踪中美 AI 能力与证据，并对照 OpenAI / Anthropic ARR 披露。
          </p>
        </div>
      </header>

      <section className="aim-dashboard" aria-label="AI 公司 ARR 与市场行情">
        <div className="aim-dashboard-controls">
          <div className="aim-issuers" role="group" aria-label="选择 ARR 公司">
            {["OpenAI", "Anthropic"].map((value) => (
              <button
                key={value}
                type="button"
                className={issuer === value ? "active" : ""}
                aria-pressed={issuer === value}
                onClick={() => setIssuer(value)}
              >
                {value}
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
            axisEvents={events}
            onAxisFocus={(event) => focusEvent(event, "axis")}
            focused={focused}
            onFocus={focusFromChart}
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
            <AppDisclosure issuer={issuer} />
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
            <table className="aim-event-table">
              <thead>
                <tr>
                  <th>日期</th>
                  <th>地区 / 公司 / 类型</th>
                  <th>里程碑与能力变化</th>
                  <th>证据与状态</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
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
                      <p>
                        <b>可用状态</b>
                        {event.status}
                      </p>
                      <p>
                        <b>证据与边界</b>
                        {event.evidence}
                      </p>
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
                ))}
              </tbody>
            </table>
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
    </div>
  );
}
