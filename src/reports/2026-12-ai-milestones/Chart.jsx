import { useEffect, useMemo, useRef, useState } from "react";
import arr from "./arr.json";
import EventAxis from "./EventAxis.jsx";
import { COMPANY as COLORS } from "./kit.jsx";
import "./chart.css";

const DAY = 86400000;
// A disclosure covering more than about a month (e.g. a full-year figure) is not a reading
// at any one date: draw it as a span over its period, never as a midpoint on the line.
const isPeriodSpan = (item) =>
  parseDate(item.periodEnd) - parseDate(item.periodStart) > 45 * DAY;
const fmtDate = (date) =>
  date ? `${date.slice(0, 4)}-${date.slice(5, 7)}-${date.slice(8, 10)}` : "—";
const parseDate = (date) => Date.parse(`${date}T00:00:00Z`);
const compact = (value) =>
  value >= 100 ? `${Math.round(value)}` : Number(value.toFixed(1)).toString();
const fullNumber = (value) =>
  Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 });
const numeric = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

function useElementWidth(ref) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const measure = () => setWidth(node.getBoundingClientRect().width);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

export default function Chart({
  start,
  end,
  issuer,
  events = [],
  axisEvents = [],
  onAxisFocus = () => {},
  focused = null,
  onFocus = () => {},
  series = [],
  baseDate,
  weekly = false,
  asOf = "9999-12-31",
}) {
  const hostRef = useRef(null);
  const tipRef = useRef(null);
  const width = useElementWidth(hostRef);
  const isMobile = width > 0 && width <= 600;
  const hasStocks = (series || []).some((item) => item?.bars?.length);
  // Two aligned panels on one shared date axis, each with its own single y-scale: ARR in
  // US$ bn on top, market % change below. Never two y-scales on one plot.
  const arrH = width && width < 500 ? 190 : 230;
  const panelGap = 30;
  const stockH = hasStocks ? (width && width < 500 ? 150 : 180) : 0;
  const margin = {
    top: 28,
    right: isMobile ? 12 : 18,
    bottom: 36,
    left: isMobile ? 43 : 54,
  };
  const plotH = arrH;
  const stockTop = margin.top + arrH + panelGap;
  const height = margin.top + arrH + (hasStocks ? panelGap + stockH : 0) + margin.bottom;
  const plotW = Math.max(1, width - margin.left - margin.right);
  const from = parseDate(start);
  const to = parseDate(end);
  const validRange = Number.isFinite(from) && Number.isFinite(to) && to > from;
  const x = (date) =>
    margin.left + ((parseDate(date) - from) / (to - from)) * plotW;
  const chartArr = useMemo(
    () =>
      arr.filter(
        (item) =>
          (!issuer || issuer === "ALL" || item.company === issuer) &&
          item.date <= asOf &&
          item.periodEnd >= start &&
          item.periodStart <= end,
      ),
    [issuer, start, end, asOf],
  );
  const values = chartArr
    .map((item) => Number(item.value))
    .filter(Number.isFinite);
  const maxY = Math.max(
    10,
    Math.ceil((Math.max(...values, 10) * 1.12) / 10) * 10,
  );
  const yArr = (value) => margin.top + plotH - (value / maxY) * plotH;
  const tickYears = useMemo(() => {
    if (!validRange) return [];
    const ticks = [];
    const span = to - from;
    const maxTicks = Math.max(2, Math.floor(plotW / 60) + 1);
    if (span > 730 * DAY) {
      const firstYear = new Date(from).getUTCFullYear();
      const lastYear = new Date(to).getUTCFullYear();
      const step = Math.max(
        1,
        Math.ceil((lastYear - firstYear) / (maxTicks - 1)),
      );
      for (let year = firstYear; year <= lastYear; year += step) {
        const tick = `${year}-01-01`;
        if (parseDate(tick) >= from && parseDate(tick) <= to) ticks.push(tick);
      }
    } else if (span > 120 * DAY) {
      const cursor = new Date(from);
      cursor.setUTCDate(1);
      if (cursor.getTime() < from) cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      const months =
        (new Date(to).getUTCFullYear() - new Date(from).getUTCFullYear()) * 12 +
        new Date(to).getUTCMonth() -
        new Date(from).getUTCMonth();
      const monthStep = Math.max(1, Math.ceil(months / (maxTicks - 1)));
      while (cursor.getTime() <= to) {
        ticks.push(cursor.toISOString().slice(0, 10));
        cursor.setUTCMonth(cursor.getUTCMonth() + monthStep);
      }
    } else {
      const step = Math.max(1, Math.ceil(span / DAY / (maxTicks - 1)));
      for (let time = from; time <= to; time += step * DAY)
        ticks.push(new Date(time).toISOString().slice(0, 10));
    }
    if (!ticks.length) ticks.push(start);
    const endYearIsLabeled =
      span > 730 * DAY &&
      ticks.some((tick) => tick.slice(0, 4) === end.slice(0, 4));
    if (ticks[ticks.length - 1] !== end && !endYearIsLabeled) {
      const gapPx = ((to - parseDate(ticks[ticks.length - 1])) / span) * plotW;
      if (gapPx < 60 && ticks.length > 1) ticks[ticks.length - 1] = end;
      else ticks.push(end);
    }
    return ticks;
  }, [start, end, validRange, from, to, plotW]);
  const eventDates = events.filter(
    (event) =>
      event.date >= start &&
      event.date <= end &&
      (!issuer ||
        issuer === "ALL" ||
        event.issuer === issuer ||
        event.company === issuer),
  );
  const inRangeFocused =
    focused?.date >= start && focused?.date <= end ? focused : null;
  const markerEvents =
    inRangeFocused &&
    !eventDates.some((event) => event.id === inRangeFocused.id)
      ? [...eventDates, inRangeFocused]
      : eventDates;
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);
  const leaveTimer = useRef(null);
  const activeTip =
    pinned ||
    hovered ||
    (inRangeFocused ? { type: "event", item: inRangeFocused } : null);
  const candleSeries = (series || []).filter((item) => item?.bars?.length);
  const bars = candleSeries.flatMap((item) =>
    item.bars
      .filter((bar) => bar.date >= start && bar.date <= end)
      .map((bar) => ({
        ...bar,
        symbol: item.symbol,
        unit: item.unit,
        color: item.color || "#9bb5ce",
      })),
  );
  const stockValues = bars.flatMap((bar) =>
    [bar.pOpen, bar.pLow, bar.pHigh, bar.pClose].filter(Number.isFinite),
  );
  const stockMin = stockValues.length ? Math.min(0, ...stockValues) : 0;
  const stockMax = stockValues.length ? Math.max(0, ...stockValues) : 1;
  const stockPad =
    stockMax === stockMin
      ? Math.max(1, Math.abs(stockMax) * 0.05)
      : (stockMax - stockMin) * 0.08;
  const yStock = (value) =>
    stockTop +
    stockH -
    ((value - (stockMin - stockPad)) / (stockMax - stockMin + stockPad * 2)) *
      stockH;
  const eventRows = [...markerEvents].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  const tickLabel = (date) =>
    to - from > 730 * DAY
      ? date.slice(0, 4)
      : to - from <= 120 * DAY
        ? date.slice(5)
        : sameYear
          ? `${Number(date.slice(5, 7))}月`
          : `${date.slice(2, 4)}.${date.slice(5, 7)}`;
  const seriesKey = series
    .map(
      (item) =>
        `${item.symbol}:${item.bars?.length || 0}:${item.bars?.[0]?.date || ""}:${item.bars?.at(-1)?.date || ""}`,
    )
    .join("|");
  useEffect(() => {
    setHovered(null);
    setPinned(null);
  }, [issuer, start, end, seriesKey, focused?.id]);
  // A pinned tooltip stays until Escape, its close button, or a press outside it and the marks.
  useEffect(() => {
    if (!pinned) return undefined;
    const onKey = (event) => event.key === "Escape" && setPinned(null);
    const onDown = (event) => {
      if (tipRef.current?.contains(event.target)) return;
      if (event.target.closest?.(".aim-arr-mark, .aim-stock-candle, .aim-event-marker")) return;
      setPinned(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [pinned]);
  useEffect(() => () => clearTimeout(leaveTimer.current), []);
  const lanes = [];
  let laneEnds = [];
  eventRows.forEach((event) => {
    const px = x(event.date);
    let lane = laneEnds.findIndex((last) => px - last > 21);
    if (lane < 0)
      lane =
        laneEnds.length < 3
          ? laneEnds.length
          : laneEnds.indexOf(Math.min(...laneEnds));
    laneEnds[lane] = px + 21;
    lanes.push({ event, px, lane });
  });

  const setTip = (type, item) => {
    clearTimeout(leaveTimer.current);
    setHovered({ type, item });
  };
  // Leaving a mark waits a moment so the pointer can travel into the tooltip and its link.
  const clearTip = () => {
    clearTimeout(leaveTimer.current);
    leaveTimer.current = setTimeout(() => setHovered(null), 400);
  };
  const pinTip = (type, item) => {
    clearTimeout(leaveTimer.current);
    setPinned({ type, item });
  };
  // Enter / Space pins the tooltip and moves focus into it, so its link is reachable by keyboard.
  const pinKey = (event, type, item) => {
    if (event.key !== "Enter" && event.key !== " ") return false;
    event.preventDefault();
    pinTip(type, item);
    requestAnimationFrame(() =>
      tipRef.current?.querySelector("a, button")?.focus(),
    );
    return true;
  };
  const handleKey = (event, item) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onFocus(item);
    }
  };
  const handleStockKey = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const nodes = [
      ...event.currentTarget
        .closest("svg")
        .querySelectorAll("[data-stock-index]"),
    ];
    const current = nodes.indexOf(event.currentTarget);
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? nodes.length - 1
          : Math.max(
              0,
              Math.min(
                nodes.length - 1,
                current + (event.key === "ArrowRight" ? 1 : -1),
              ),
            );
    event.preventDefault();
    nodes[next]?.focus();
  };

  return (
    <section
      className="aim-chart"
      data-testid="main-chart"
      aria-label="收入运行率、市场行情与事件时间轴"
    >
      <div className="aim-chart-head">
        <div>
          <h2>年化收入运行率与市场行情</h2>
          <p className="aim-chart-caveat">
            年化口径含用量收入，并非全年营收；横线标示观测期，实线横条为整年等长期披露（不落在单一日期，不参与连线），虚线仅连接同类时点数据。
          </p>
          <p>
            上下两栏共用日期轴、各用一条纵轴：上栏为十亿美元，下栏为所选标的的涨跌幅。点按标记可固定说明框，按 Esc 关闭。
          </p>
        </div>
        <div className="aim-chart-legend">
          {["OpenAI", "Anthropic"]
            .filter((company) => !issuer || issuer === "ALL" || issuer === company)
            .map((company) => (
              <span key={company}>
                <i className="arr-key official" style={{ "--arr-color": COLORS[company] }} />
                {company}
              </span>
            ))}
          <span>
            <i className="arr-key official is-neutral" />
            公司披露
          </span>
          <span>
            <i className="arr-key reported is-neutral" />
            媒体报道
          </span>
          {candleSeries.map((item) => (
            <span key={item.symbol}>
              <i
                className="stock-key"
                style={{ borderColor: item.color || "#9bb5ce" }}
              />
              {item.symbol}
            </span>
          ))}
        </div>
      </div>
      <div className="aim-chart-scroll" ref={hostRef}>
        {validRange && width > 0 ? (
          <svg
            className="aim-chart-svg"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-labelledby="aim-chart-title aim-chart-desc"
          >
            <title id="aim-chart-title">AI 公司年化收入运行率与市场行情</title>
            <desc id="aim-chart-desc">
              上栏为十亿美元年化收入，下栏为行情涨跌幅，两栏共用日期轴；事件标记可聚焦对应里程碑。
            </desc>
            {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
              const yy = yArr(maxY * fraction);
              return (
                <g key={`arr-${fraction}`}>
                  <line x1={margin.left} x2={width - margin.right} y1={yy} y2={yy} className="aim-grid" />
                  <text x={margin.left - 8} y={yy + 3} textAnchor="end" className="aim-axis">
                    {compact(maxY * fraction)}
                  </text>
                </g>
              );
            })}
            <text x={margin.left} y={margin.top - 12} className="aim-panel-title">
              年化收入（十亿美元）
            </text>
            <line x1={margin.left} x2={margin.left} y1={margin.top} y2={margin.top + arrH} className="aim-axis-line" />
            {hasStocks && (
              <g>
                <text x={margin.left} y={stockTop - 10} className="aim-panel-title">
                  行情涨跌幅（%，基准 {baseDate || "—"} 收盘 = 0）
                </text>
                {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
                  const pct = stockMin - stockPad + fraction * (stockMax - stockMin + stockPad * 2);
                  const yy = yStock(pct);
                  return (
                    <g key={`stock-${fraction}`}>
                      <line x1={margin.left} x2={width - margin.right} y1={yy} y2={yy} className="aim-grid" />
                      <text x={margin.left - 8} y={yy + 3} textAnchor="end" className="aim-axis">
                        {`${pct > 0 ? "+" : ""}${pct.toFixed(0)}%`}
                      </text>
                    </g>
                  );
                })}
                {stockMin <= 0 && stockMax >= 0 && (
                  <line x1={margin.left} x2={width - margin.right} y1={yStock(0)} y2={yStock(0)} className="aim-zero-line" />
                )}
                <line x1={margin.left} x2={margin.left} y1={stockTop} y2={stockTop + stockH} className="aim-axis-line" />
              </g>
            )}
            {tickYears.map((date) => {
              const px = x(date);
              const anchor =
                px < 38 ? "start" : px > width - 38 ? "end" : "middle";
              return (
                <g key={date}>
                  <line
                    x1={px}
                    x2={px}
                    y1={height - margin.bottom}
                    y2={height - margin.bottom + 5}
                    className="aim-axis-line"
                  />
                  <text
                    x={px}
                    y={height - 13}
                    textAnchor={anchor}
                    className="aim-axis"
                  >
                    {tickLabel(date)}
                  </text>
                </g>
              );
            })}
            {candleSeries.map((item) => {
              const rows = bars.filter((bar) => bar.symbol === item.symbol);
              const points = rows.filter((bar) => numeric(bar.pClose));
              const color = item.color || "#9bb5ce";
              const closeOnly = points.every(
                (bar) => ![bar.pOpen, bar.pHigh, bar.pLow].every(numeric),
              );
              if (closeOnly) {
                let segments = [];
                let segment = [];
                points.forEach((bar) => {
                  const gap =
                    segment.length &&
                    parseDate(bar.date) -
                      parseDate(segment[segment.length - 1].date) >
                      (weekly ? 10 : 4) * DAY;
                  if (gap) {
                    segments.push(segment);
                    segment = [];
                  }
                  segment.push(bar);
                });
                if (segment.length) segments.push(segment);
                return (
                  <g key={item.symbol}>
                    {segments.map((line, i) => (
                      <path
                        key={i}
                        d={line
                          .map(
                            (bar, j) =>
                              `${j ? "L" : "M"} ${x(bar.date)} ${yStock(Number(bar.pClose))}`,
                          )
                          .join(" ")}
                        className="aim-stock-line"
                        stroke={color}
                      />
                    ))}
                    {points.map((bar, i) => (
                      <circle
                        key={bar.date}
                        className="aim-stock-candle"
                        data-stock-index="true"
                        cx={x(bar.date)}
                        cy={yStock(Number(bar.pClose))}
                        r="3"
                        fill={color}
                        tabIndex={i === 0 ? 0 : -1}
                        role="img"
                        aria-label={`${bar.symbol}, ${bar.date}, 仅收盘价 ${numeric(bar.close) ? fullNumber(Number(bar.close)) : "—"} ${bar.unit}, 涨跌 ${numeric(bar.pClose) ? Number(bar.pClose).toFixed(1) : "—"}%`}
                        onKeyDown={(event) => {
                          if (!pinKey(event, "bar", bar)) handleStockKey(event);
                        }}
                        onClick={() => pinTip("bar", bar)}
                        onMouseEnter={() => setTip("bar", bar)}
                        onMouseLeave={(event) => {
                          if (!event.currentTarget.matches(":focus"))
                            clearTip();
                        }}
                        onFocus={() => setTip("bar", bar)}
                        onBlur={clearTip}
                      />
                    ))}
                  </g>
                );
              }
              return (
                <g key={item.symbol}>
                  {rows.map((bar, i) => {
                    const xx = x(bar.date);
                    const candleW = Math.max(
                      1.5,
                      Math.min(4, plotW / Math.max(50, bars.length * 2.4)),
                    );
                    const open = numeric(bar.pOpen) ? Number(bar.pOpen) : null;
                    const close = numeric(bar.pClose)
                      ? Number(bar.pClose)
                      : null;
                    const low = numeric(bar.pLow) ? Number(bar.pLow) : null;
                    const high = numeric(bar.pHigh) ? Number(bar.pHigh) : null;
                    const hasOhlc = [open, close, low, high].every(
                      (v) => v !== null,
                    );
                    if (close === null) return null;
                    const up = open !== null && close >= open;
                    const yy = yStock(close);
                    return (
                      <g
                        key={`${bar.symbol}-${bar.date}`}
                        className="aim-stock-candle"
                        data-stock-index="true"
                        tabIndex={
                          i === rows.findIndex((row) => numeric(row.pClose))
                            ? 0
                            : -1
                        }
                        role="img"
                        aria-label={`${bar.symbol}, ${bar.date}, 收盘 ${numeric(bar.close) ? fullNumber(Number(bar.close)) : "—"} ${bar.unit}, 涨跌 ${numeric(bar.pClose) ? Number(bar.pClose).toFixed(1) : "—"}%`}
                        onKeyDown={(event) => {
                          if (!pinKey(event, "bar", bar)) handleStockKey(event);
                        }}
                        onClick={() => pinTip("bar", bar)}
                        onMouseEnter={() => setTip("bar", bar)}
                        onMouseLeave={(event) => {
                          if (!event.currentTarget.matches(":focus"))
                            clearTip();
                        }}
                        onFocus={() => setTip("bar", bar)}
                        onBlur={clearTip}
                      >
                        <line
                          x1={xx}
                          x2={xx}
                          y1={hasOhlc ? yStock(high) : yy - 3}
                          y2={hasOhlc ? yStock(low) : yy + 3}
                          stroke={color}
                          strokeWidth="1"
                        />
                        <rect
                          x={xx - candleW / 2}
                          y={
                            hasOhlc
                              ? Math.min(yStock(open), yStock(close))
                              : yy - 2
                          }
                          width={candleW}
                          height={
                            hasOhlc
                              ? Math.max(
                                  1.5,
                                  Math.abs(yStock(open) - yStock(close)),
                                )
                              : 4
                          }
                          fill={hasOhlc && up ? color : "#091524"}
                          stroke={color}
                          strokeWidth="1.2"
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {["OpenAI", "Anthropic"].flatMap((company) =>
              ["official", "reported"].map((kind) => {
                const points = chartArr
                  .filter(
                    (item) =>
                      item.company === company &&
                      item.kind === kind &&
                      !isPeriodSpan(item),
                  )
                  .map((item) => ({
                    ...item,
                    center:
                      (parseDate(item.periodStart) +
                        parseDate(item.periodEnd)) /
                      2,
                  }))
                  .filter((item) => item.center >= from && item.center <= to)
                  .sort((a, b) => a.center - b.center);
                const segments = [];
                let segment = [];
                points.forEach((point) => {
                  if (
                    segment.length &&
                    point.center - segment[segment.length - 1].center >
                      550 * DAY
                  ) {
                    segments.push(segment);
                    segment = [];
                  }
                  segment.push(point);
                });
                if (segment.length > 1) segments.push(segment);
                return segments.map((line, index) => (
                  <path
                    key={`${company}-${kind}-link-${index}`}
                    d={line
                      .map(
                        (item, i) =>
                          `${i ? "L" : "M"} ${margin.left + ((item.center - from) / (to - from)) * plotW} ${yArr(item.value)}`,
                      )
                      .join(" ")}
                    className={`aim-arr-link ${kind === "reported" ? "is-reported" : ""}`}
                    style={{ "--arr-color": COLORS[company] }}
                  />
                ));
              }),
            )}
            {chartArr.map((item) => {
              const left = Math.max(from, parseDate(item.periodStart));
              const right = Math.min(to, parseDate(item.periodEnd));
              const x1 = margin.left + ((left - from) / (to - from)) * plotW;
              const x2 = margin.left + ((right - from) / (to - from)) * plotW;
              const mid =
                (parseDate(item.periodStart) + parseDate(item.periodEnd)) / 2;
              const xx = margin.left + ((mid - from) / (to - from)) * plotW;
              const yy = yArr(item.value);
              const official = item.kind === "official";
              const span = isPeriodSpan(item);
              // Spans are interactive wherever they are on screen; points only at their date.
              const interactive = span ? right >= left : mid >= from && mid <= to;
              const pointVisible = !span && interactive;
              return (
                <g
                  key={`${item.company}-${item.date}-${item.periodStart}-${item.value}`}
                  className={`aim-arr-mark ${official ? "is-official" : "is-reported"}${span ? " is-span" : ""}`}
                  style={{ "--arr-color": COLORS[item.company] }}
                  tabIndex={interactive ? 0 : -1}
                  role="img"
                  aria-label={`${item.company}, ${fmtDate(item.periodStart)} to ${fmtDate(item.periodEnd)}, ${item.qualifier || ""} ${item.value} 十亿美元年化收入`}
                  onKeyDown={(event) => interactive && pinKey(event, "arr", item)}
                  onMouseEnter={() => interactive && setTip("arr", item)}
                  onMouseLeave={clearTip}
                  onFocus={() => interactive && setTip("arr", item)}
                  onBlur={clearTip}
                >
                  {(span ? interactive : x2 - x1 > 1) && (
                    <line
                      x1={x1}
                      x2={Math.max(x1 + 3, x2)}
                      y1={yy}
                      y2={yy}
                      className={`aim-arr-period${span ? " is-span" : ""}`}
                    />
                  )}
                  {span && interactive && (
                    <line
                      x1={x1}
                      x2={Math.max(x1 + 3, x2)}
                      y1={yy}
                      y2={yy}
                      className="aim-hit aim-arr-span-hit"
                      onClick={() => pinTip("arr", item)}
                    />
                  )}
                  {pointVisible &&
                    (official ? (
                      <circle cx={xx} cy={yy} r="4.2" className="aim-arr-dot" />
                    ) : (
                      <path
                        d={`M ${xx} ${yy - 5} l 5 5 l -5 5 l -5 -5 z`}
                        className="aim-arr-diamond"
                      />
                    ))}
                  {pointVisible && (
                    <circle
                      cx={xx}
                      cy={yy}
                      r="10"
                      className="aim-hit"
                      onClick={() => pinTip("arr", item)}
                    />
                  )}
                </g>
              );
            })}
            {["OpenAI", "Anthropic"].map((company) => {
              // Direct label at each company's latest visible point reading.
              const last = chartArr
                .filter((item) => item.company === company && !isPeriodSpan(item))
                .map((item) => ({ ...item, center: (parseDate(item.periodStart) + parseDate(item.periodEnd)) / 2 }))
                .filter((item) => item.center >= from && item.center <= to)
                .sort((a, b) => a.center - b.center)
                .at(-1);
              if (!last) return null;
              const lx = margin.left + ((last.center - from) / (to - from)) * plotW;
              return (
                <text
                  key={`end-${company}`}
                  x={lx - 8}
                  y={yArr(last.value) - 9}
                  textAnchor="end"
                  className="aim-arr-end-label"
                >
                  {company} {last.qualifier}
                  {fullNumber(last.value)}
                </text>
              );
            })}
            {lanes.map(({ event, px, lane }, index) => (
              <g
                key={event.id || `${event.date}-${index}`}
                className={`aim-event-marker${focused?.id === event.id ? " is-focused" : ""}`}
                tabIndex="0"
                role="button"
                aria-label={`${event.date}: ${event.title || event.name || event.company || "里程碑"}`}
                onClick={() => onFocus(event)}
                onKeyDown={(e) => handleKey(e, event)}
                onMouseEnter={() => setTip("event", event)}
                onMouseLeave={clearTip}
                onFocus={() => setTip("event", event)}
                onBlur={clearTip}
              >
                <line
                  x1={px}
                  x2={px}
                  y1={margin.top + 10 + lane * 15}
                  y2={height - margin.bottom}
                  className="aim-event-guide"
                />
                <circle
                  cx={px}
                  cy={margin.top + 8 + lane * 15}
                  r="8"
                  className="aim-event-badge"
                />
                <text
                  x={px}
                  y={margin.top + 11 + lane * 15}
                  textAnchor="middle"
                  className="aim-event-number"
                >
                  {index + 1}
                </text>
                <circle
                  cx={px}
                  cy={margin.top + 8 + lane * 15}
                  r="12"
                  className="aim-hit"
                />
              </g>
            ))}
          </svg>
        ) : (
          <div className="aim-chart-empty">
            {validRange ? "正在测量图表…" : "日期范围不可用，无法绘制图表。"}
          </div>
        )}
        {activeTip && (
          <div
            ref={tipRef}
            className={`aim-chart-tooltip${pinned ? " is-pinned" : ""}`}
            role={pinned ? "dialog" : "status"}
            aria-label={pinned ? "固定的图表说明" : undefined}
            onMouseEnter={() => clearTimeout(leaveTimer.current)}
            onMouseLeave={() => !pinned && clearTip()}
            onFocus={() => clearTimeout(leaveTimer.current)}
          >
            {pinned && (
              <button
                type="button"
                className="aim-tip-close"
                aria-label="关闭说明（Esc）"
                onClick={() => setPinned(null)}
              >
                ×
              </button>
            )}
            {activeTip.type === "arr" ? (
              <>
                <strong>
                  {activeTip.item.company} · 年化收入运行率{" "}
                  {activeTip.item.qualifier} ${fullNumber(activeTip.item.value)}
                  B
                </strong>
                <span>披露日期：{fmtDate(activeTip.item.date)}</span>
                <span>
                  覆盖期间：{fmtDate(activeTip.item.periodStart)} —{" "}
                  {fmtDate(activeTip.item.periodEnd)} · {activeTip.item.asOf}
                </span>
                <span>
                  {activeTip.item.kind === "official" ? "公司披露" : "媒体报道"}{" "}
                  · {activeTip.item.metric}
                </span>
                <a
                  href={activeTip.item.source}
                  target="_blank"
                  rel="noreferrer"
                >
                  {activeTip.item.sourceTitle || "查看来源"} ↗
                </a>
              </>
            ) : activeTip.type === "bar" ? (
              <>
                <strong>
                  {activeTip.item.symbol} · {activeTip.item.date}
                </strong>
                <span>
                  OHLC：
                  {[
                    activeTip.item.open,
                    activeTip.item.high,
                    activeTip.item.low,
                    activeTip.item.close,
                  ]
                    .map((v) => (numeric(v) ? fullNumber(Number(v)) : "—"))
                    .join(" / ")}{" "}
                  {activeTip.item.unit}
                </span>
                <span>
                  区间变化：
                  {[
                    activeTip.item.pOpen,
                    activeTip.item.pHigh,
                    activeTip.item.pLow,
                    activeTip.item.pClose,
                  ]
                    .map((v) => (numeric(v) ? `${Number(v).toFixed(2)}%` : "—"))
                    .join(" / ")}
                </span>
                <span>
                  {weekly
                    ? `周线区间：${activeTip.item.from || activeTip.item.date} — ${activeTip.item.date}`
                    : "日线交易日"}
                  ；未填补非交易日
                </span>
                {![
                  activeTip.item.open,
                  activeTip.item.high,
                  activeTip.item.low,
                ].every(numeric) && (
                  <span>仅收盘价；开盘价和高低价未提供。</span>
                )}
              </>
            ) : (
              <>
                <strong>
                  {activeTip.item.date} ·{" "}
                  {activeTip.item.title ||
                    activeTip.item.name ||
                    activeTip.item.company ||
                    "里程碑"}
                </strong>
                <span>
                  {activeTip.item.company || ""} · {activeTip.item.type || ""} ·{" "}
                  {activeTip.item.status || ""}
                </span>
                {activeTip.item.source && (
                  <a
                    href={activeTip.item.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {activeTip.item.sourceTitle || "来源"} ↗
                  </a>
                )}
              </>
            )}
          </div>
        )}
      </div>
      {chartArr.length === 0 && (
        <p className="aim-chart-note">
          所选区间暂无 {issuer && issuer !== "ALL" ? issuer : "公司"}{" "}
          年化收入披露。
        </p>
      )}
      {width > 0 && validRange && (
        <EventAxis
          events={axisEvents}
          focused={inRangeFocused}
          onFocus={onAxisFocus}
          left={margin.left}
          width={plotW}
          markerWidth={isMobile ? 44 : 96}
          x={(date) => x(date) - margin.left}
          ticks={tickYears.map((date) => ({ date, label: tickLabel(date) }))}
          compact={isMobile}
        />
      )}
    </section>
  );
}
