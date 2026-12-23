import { useMemo, useRef, useState, useEffect } from "react";
import prices from "./prices.json";
import historicalReturns from "./historical-returns.json";
import { buildMarket } from "./marketMath.js";
import Chart from "./Chart.jsx";
import "./market.css";

const symbols = Object.keys(prices);
const colors = ["#5aa469", "#c46fb0"]; // TICKER in kit.jsx
const SNDK_FIRST_DAY = "2025-02-24";

function parseCsv(text) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  if (lines.length < 2) throw new Error("CSV 至少需要表头和一行数据。");
  const header = lines[0].split(",").map((x) => x.trim().toLowerCase());
  const dateColumn = header.indexOf("date");
  const closeColumn = header.indexOf("close");
  const hasOHLC = ["open", "high", "low"].every((key) => header.includes(key));
  if (dateColumn < 0 || closeColumn < 0)
    throw new Error("表头必须包含 date,close；也可加入 open,high,low。");
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split(",").map((x) => x.trim());
    const date = cells[dateColumn];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || ""))
      throw new Error(`第 ${index + 2} 行日期须为 YYYY-MM-DD。`);
    if (date === "2025-01-20")
      throw new Error("2025-01-20 为美国市场休市日，不接受该日期行情。");
    const parsed = new Date(`${date}T00:00:00Z`);
    if (
      !Number.isFinite(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    )
      throw new Error(`第 ${index + 2} 行日期无效。`);
    const day = parsed.getUTCDay();
    if (day === 0 || day === 6)
      throw new Error(`第 ${index + 2} 行落在周末；请只导入交易日。`);
    const values = hasOHLC
      ? ["open", "high", "low", "close"].map((key) =>
          Number(cells[header.indexOf(key)]),
        )
      : [null, null, null, Number(cells[closeColumn])];
    if (values.some((v) => v !== null && (!Number.isFinite(v) || v <= 0)))
      throw new Error(`第 ${index + 2} 行价格须为正数。`);
    if (
      hasOHLC &&
      (values[1] < Math.max(values[0], values[3], values[2]) ||
        values[2] > Math.min(values[0], values[3]))
    )
      throw new Error(`第 ${index + 2} 行 OHLC 高低价不一致。`);
    return hasOHLC ? [date, ...values] : [date, values[3]];
  });
  for (let i = 1; i < rows.length; i += 1)
    if (rows[i][0] <= rows[i - 1][0])
      throw new Error("日期必须严格递增且不能重复。");
  return rows;
}

function packagedQuote(symbol) {
  const snapshot = historicalReturns[symbol];
  return {
    unit: "（基准=100）",
    adjustment: "历史价格归一化（首日收盘=100），不含分红，不是实时报价。",
    data: snapshot.data,
  };
}

export default function Market({
  start,
  end,
  issuer,
  events,
  axisEvents,
  onAxisFocus,
  focused,
  onFocus,
  children,
  asOf = "9999-12-31",
}) {
  const [selected, setSelected] = useState([]);
  const [targetSymbol, setTargetSymbol] = useState("");
  const [imports, setImports] = useState({});
  const [importSource, setImportSource] = useState("");
  const [adjustment, setAdjustment] = useState("");
  const [customAdjustment, setCustomAdjustment] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [localQuotes, setLocalQuotes] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    if (
      window.location.hostname !== "127.0.0.1" ||
      window.location.port !== "4287"
    )
      return undefined;
    const controller = new AbortController();
    fetch("/__local/market.json", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("local data unavailable");
        return response.json();
      })
      .then((data) => {
        if (data && typeof data === "object") setLocalQuotes(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const quotes = useMemo(
    () =>
      Object.fromEntries(
        symbols.map((symbol) => [
          symbol,
          {
            unit: prices[symbol].unit,
            kind: prices[symbol].kind,
            ...(imports[symbol] ??
              localQuotes?.[symbol] ??
              packagedQuote(symbol)),
          },
        ]),
      ),
    [imports, localQuotes],
  );
  const market = useMemo(
    () => buildMarket(selected, quotes, start, end < asOf ? end : asOf),
    [selected, quotes, start, end, asOf],
  );
  const sourceSymbol = selected.includes(targetSymbol)
    ? targetSymbol
    : selected[0];
  const importReady = Boolean(
    sourceSymbol &&
      importSource.trim() &&
      adjustment &&
      (adjustment !== "other" || customAdjustment.trim()),
  );
  const hasImportedQuotes = Object.keys(imports).length > 0;
  const localSource = Object.values(localQuotes ?? {}).find(
    (quote) => quote?.data?.length,
  )?.source;
  const sourceStatus = hasImportedQuotes
    ? "本页 CSV · 按各文件注明的来源与口径"
    : localQuotes &&
        Object.values(localQuotes).some((quote) => quote?.data?.length)
      ? `本机 · ${localSource || "Yahoo Finance"} · 拆股调整，不含分红`
      : "历史行情截至 2026-12-18 · 拆股调整，不含分红 · 不含实时价格";

  const setSymbol = (symbol) => {
    setError("");
    setNotice("");
    setSelected((current) =>
      current.includes(symbol)
        ? current.filter((item) => item !== symbol)
        : current.length < 2
          ? [...current, symbol]
          : current,
    );
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !sourceSymbol) return;
    setError("");
    setNotice("");
    try {
      const data = parseCsv(await file.text());
      if (sourceSymbol === "SNDK" && data[0][0] < SNDK_FIRST_DAY)
        throw new Error("SNDK 仅接受 2025-02-24 及之后的独立上市行情。");
      const label =
        adjustment === "other"
          ? customAdjustment.trim()
          : adjustment === "split"
            ? "拆股调整，现金分红不再投资"
            : "未作拆股调整，现金分红不再投资";
      setImports((current) => ({
        ...current,
        [sourceSymbol]: {
          source: importSource.trim(),
          adjustment: label,
          data,
        },
      }));
      setNotice(
        `${sourceSymbol} 已在本页载入 ${data.length} 行；关闭或刷新页面后数据会清除。`,
      );
      if (fileRef.current) fileRef.current.value = "";
    } catch (e) {
      setError(e.message || "无法读取该 CSV。");
    }
  };

  return (
    <section className="market-panel" aria-label="同期市场行情">
      <p className="market-source-status">{sourceStatus}</p>
      <div
        className="market-ticker"
        role="group"
        aria-label="选择市场标的，最多两个"
      >
        {symbols.map((symbol) => {
          const active = selected.includes(symbol);
          const item = prices[symbol];
          const kind =
            item.kind === "指数"
              ? "指数"
              : item.kind === "ETF"
                ? "ETF"
                : "个股";
          return (
            <button
              key={symbol}
              type="button"
              title={`${item.name} · ${kind}`}
              className={`market-symbol${active ? " is-selected" : ""}`}
              disabled={selected.length === 2 && !active}
              aria-pressed={active}
              onClick={() => setSymbol(symbol)}
              style={{
                "--symbol-color":
                  colors[Math.max(0, selected.indexOf(symbol)) % 2],
              }}
            >
              <span className="market-check" aria-hidden="true">
                {active ? "✓" : ""}
              </span>
              <b>{symbol}</b>
            </button>
          );
        })}
        <span className="market-count" aria-live="polite">
          {selected.length}/2
        </span>
        {selected.length > 0 && (
          <button
            className="market-reset-selection"
            type="button"
            onClick={() => {
              setSelected([]);
              setError("");
              setNotice("");
            }}
          >
            清除
          </button>
        )}
      </div>
      <p className="market-kind-legend">
        指数：SOX · ETF：SMH、BUG、IGV · 个股：MU、NVDA、SNDK、ASML、LITE
      </p>
      <Chart
        start={start}
        end={end}
        issuer={issuer}
        events={events}
        axisEvents={axisEvents}
        onAxisFocus={onAxisFocus}
        focused={focused}
        onFocus={onFocus}
        series={market.series}
        baseDate={market.baseDate}
        weekly={market.weekly}
        asOf={asOf}
      />
      {children}
      {!selected.length ? (
        <p className="market-empty">
          选择 1–2
          个标的查看区间涨跌幅，或在下方导入自己的 CSV。
        </p>
      ) : (
        <>
          {market.reason && (
            <p className="market-chart-note">{market.reason}</p>
          )}
          {market.baseNotice && (
            <p className="market-chart-note market-base-notice" role="status" data-testid="base-notice">
              {market.baseNotice}
            </p>
          )}
          <p className="market-chart-note">
            {!market.series.length
              ? "该区间暂无行情数据。"
              : market.weekly
                ? market.series.every((line) =>
                    line.bars.every((bar) => bar.open != null),
                  )
                  ? "按周聚合开高低收。"
                  : "按周显示收盘价序列；缺少 OHLC 的周不画开高低。"
                : market.series.every((line) =>
                      line.bars.every((bar) => bar.open != null),
                    )
                  ? "按日显示开高低收。"
                  : "按日显示收盘价序列；缺少 OHLC 的记录显示为折线。"}{" "}
            基准收盘日：{market.baseDate || "无"}
            ；缺失日期不补齐。行情与事件仅作时间对照，不表示因果关系。
          </p>
          <details className="market-sources-details">
            <summary>数据来源与口径</summary>
            <div className="market-sources">
              {selected.map((symbol) => {
                const q = quotes[symbol];
                const item = prices[symbol];
                const bars =
                  market.series.find((line) => line.symbol === symbol)?.bars ??
                  [];
                const coverage = bars.length
                  ? `${bars[0].from || bars[0].date}–${bars.at(-1).date} · ${bars.length} ${market.weekly ? "周" : "日"}记录`
                  : "区间暂无可绘制数据";
                return (
                  <div className="market-source-row" key={symbol}>
                    <div className="market-source-copy">
                      <strong>
                        {symbol} · {q.kind} · {coverage}
                      </strong>
                      <span>
                        {[
                          q.data?.length ? q.source : item.source,
                          q.adjustment || item.adjustment,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </div>
                    <a href={item.source} target="_blank" rel="noreferrer">
                      参考页 ↗
                    </a>
                  </div>
                );
              })}
            </div>
          </details>
          <details className="market-import">
            <summary>本地导入日线 CSV（仅保存在当前页面）</summary>
            <div className="market-import-body">
              {selected.length > 1 && (
                <label>
                  导入到
                  <select
                    value={sourceSymbol}
                    onChange={(e) => setTargetSymbol(e.target.value)}
                  >
                    {selected.map((symbol) => (
                      <option key={symbol}>{symbol}</option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                数据来源
                <input
                  value={importSource}
                  onChange={(e) => setImportSource(e.target.value)}
                  placeholder="来源名称或网址"
                />
              </label>
              <label>
                价格口径
                <select
                  value={adjustment}
                  onChange={(e) => setAdjustment(e.target.value)}
                >
                  <option value="">请选择</option>
                  <option value="split">拆股调整</option>
                  <option value="raw">未作拆股调整</option>
                  <option value="other">其他（填写说明）</option>
                </select>
              </label>
              {adjustment === "other" && (
                <label>
                  口径说明
                  <input
                    value={customAdjustment}
                    onChange={(e) => setCustomAdjustment(e.target.value)}
                  />
                </label>
              )}
              <label
                className={`market-file-label${!importReady ? " is-disabled" : ""}`}
              >
                选择 {sourceSymbol} CSV
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,text/csv"
                  disabled={!importReady}
                  onChange={onFile}
                />
              </label>
              <p className="market-csv-help">
                支持 <code>date,close</code> 或{" "}
                <code>date,open,high,low,close</code>；ISO
                日期升序、只含工作日、价格为正。SNDK 起始日为
                2025-02-24，拒绝更早数据。
              </p>
              {imports[sourceSymbol] && (
                <button
                  className="market-reset"
                  type="button"
                  onClick={() => {
                    setImports((current) => {
                      const next = { ...current };
                      delete next[sourceSymbol];
                      return next;
                    });
                    setNotice(`${sourceSymbol} 导入数据已清除。`);
                  }}
                >
                  清除 {sourceSymbol} 导入数据
                </button>
              )}
              {error && (
                <p className="market-error" role="alert">
                  {error}
                </p>
              )}
              {notice && (
                <p className="market-notice" role="status">
                  {notice}
                </p>
              )}
            </div>
          </details>
        </>
      )}
    </section>
  );
}
