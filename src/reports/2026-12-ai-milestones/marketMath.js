const asDate = (value) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(`${value}T00:00:00Z`));

function quoteRows(quote) {
  return (quote?.data ?? [])
    .map((row) => {
      if (Array.isArray(row)) {
        const [date, ...values] = row;
        if (values.length === 4)
          return {
            date,
            open: Number(values[0]),
            high: Number(values[1]),
            low: Number(values[2]),
            close: Number(values[3]),
          };
        return {
          date,
          open: null,
          high: null,
          low: null,
          close: Number(values[0]),
        };
      }
      return {
        date: row?.date,
        open: row?.open == null ? null : Number(row.open),
        high: row?.high == null ? null : Number(row.high),
        low: row?.low == null ? null : Number(row.low),
        close: Number(row?.close),
      };
    })
    .filter(
      (row) => asDate(row.date) && Number.isFinite(row.close) && row.close > 0,
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

function monday(date) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

function aggregateWeekly(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = monday(row.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.values()].map((bars) => ({
    date: bars.at(-1).date,
    from: bars[0].date,
    open: bars.every((bar) => bar.open != null) ? bars[0].open : null,
    high: bars.every((bar) => bar.high != null)
      ? Math.max(...bars.map((bar) => bar.high))
      : null,
    low: bars.every((bar) => bar.low != null)
      ? Math.min(...bars.map((bar) => bar.low))
      : null,
    close: bars.at(-1).close,
  }));
}

function asPercent(bar, base) {
  const percent = (value) => (value == null ? null : (value / base - 1) * 100);
  return {
    ...bar,
    pOpen: percent(bar.open),
    pHigh: percent(bar.high),
    pLow: percent(bar.low),
    pClose: percent(bar.close),
  };
}

/** Prepare comparable daily or weekly percentage OHLC rows from quote records. */
export function buildMarket(selected, quotes, start, end) {
  if (!Array.isArray(selected) || !start || !end || start > end)
    return {
      series: [],
      baseDate: null,
      weekly: false,
      reason: "报告日期范围不可用。",
    };
  const weekly =
    Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`) >
    250 * 86400000;
  const inRange = Object.fromEntries(
    selected.map((symbol) => [
      symbol,
      quoteRows(quotes?.[symbol]).filter(
        (row) => row.date >= start && row.date <= end,
      ),
    ]),
  );
  const available = selected.filter((symbol) => inRange[symbol].length);
  if (!available.length)
    return {
      series: [],
      baseDate: null,
      weekly,
      reason: "所选标的在报告区间内暂无行情记录。",
    };
  const dateSets = Object.fromEntries(
    available.map((symbol) => [
      symbol,
      new Set(inRange[symbol].map((row) => row.date)),
    ]),
  );
  const commonDates =
    available.length === selected.length && selected.length > 1
      ? inRange[selected[0]]
          .map((row) => row.date)
          .filter((date) =>
            selected.every((symbol) => dateSets[symbol].has(date)),
          )
      : [];
  const comparable = selected.length === 1 || commonDates.length > 0;
  const displayed = comparable
    ? selected.filter((symbol) => inRange[symbol].length)
    : [available[0]];
  const baseDate = commonDates[0] ?? inRange[displayed[0]][0]?.date ?? null;
  const series = displayed.map((symbol) => {
    const rows = inRange[symbol].filter((row) => row.date >= baseDate);
    const baseline =
      rows.find((row) => row.date === baseDate)?.close ?? rows[0].close;
    const clipped = weekly ? aggregateWeekly(rows) : rows;
    const selectionIndex = selected.indexOf(symbol);
    return {
      symbol,
      unit: quotes?.[symbol]?.unit ?? (symbol === "SOX" ? "点" : "USD"),
      // Ticker hues validated on the dark chart surface (kit.jsx TICKER).
      color: selectionIndex === 0 ? "#5aa469" : "#c46fb0",
      bars: clipped.map((row) => asPercent(row, baseline)),
    };
  });
  // When one series starts later (e.g. SNDK after its listing), the shared base moves to its
  // first session and the earlier history of the other series is dropped: say so explicitly.
  const late = displayed.filter((symbol) => inRange[symbol][0].date === baseDate);
  const dropped = displayed
    .filter((symbol) => inRange[symbol][0].date < baseDate)
    .map((symbol) => ({
      symbol,
      from: inRange[symbol][0].date,
      to: inRange[symbol].filter((row) => row.date < baseDate).at(-1).date,
    }));
  const baseNotice = dropped.length
    ? `${late.join("、")} 的行情从 ${baseDate} 才开始，两项对比的基准日因此移到 ${baseDate}；${dropped
        .map((item) => `${item.symbol} ${item.from} 至 ${item.to} 的走势`)
        .join("、")}未显示。`
    : displayed.length === 1 &&
        Date.parse(`${baseDate}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`) > 7 * 86400000
      ? `${displayed[0]} 的行情从 ${baseDate} 才开始，此前区间为空白。`
      : "";
  const unavailable = selected.filter((symbol) => !inRange[symbol].length);
  const reason = unavailable.length
    ? `${unavailable.join("、")} 在该区间无行情；当前仅显示 ${displayed.join("、")}。`
    : selected.length > 1 && !comparable
      ? "两项标的没有共同可见交易日，当前仅显示有行情的一项。"
      : "";
  return {
    series,
    baseDate,
    weekly,
    reason,
    baseNotice,
    dropped,
  };
}

export default buildMarket;
