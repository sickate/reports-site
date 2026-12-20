import { useMemo, useRef, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import prices from './prices.json';
import './market.css';

const symbols = Object.keys(prices);
const colors = ['#66d9ef', '#ffc06d'];
const SNDK_FIRST_DAY = '2025-02-24';

function csvRows(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) throw new Error('CSV 至少需要表头和一行数据。');
  const header = lines[0].split(',').map((x) => x.trim().toLowerCase());
  const dateColumn = header.indexOf('date');
  const closeColumn = header.indexOf('close');
  if (dateColumn < 0 || closeColumn < 0) throw new Error('表头必须包含 date,close。');
  const rows = lines.slice(1).map((line, index) => {
    const cells = line.split(',').map((x) => x.trim());
    const date = cells[dateColumn];
    const close = Number(cells[closeColumn]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error(`第 ${index + 2} 行日期须为 YYYY-MM-DD。`);
    const parsed = new Date(`${date}T00:00:00Z`);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      throw new Error(`第 ${index + 2} 行日期无效。`);
    }
    const day = parsed.getUTCDay();
    if (day === 0 || day === 6) throw new Error(`第 ${index + 2} 行落在周末；请只导入交易日。`);
    if (!Number.isFinite(close) || close <= 0) throw new Error(`第 ${index + 2} 行 close 须为正数。`);
    return { date, close };
  });
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i].date <= rows[i - 1].date) throw new Error('日期必须严格递增且不能重复。');
  }
  return rows;
}

function packagedRows(rows) {
  return (rows ?? []).map((row) => Array.isArray(row)
    ? { date: row[0], close: Number(row[1]) }
    : row).filter((row) => row && typeof row.date === 'string' && Number.isFinite(Number(row.close)) && Number(row.close) > 0);
}

function weekdaysBetween(start, end) {
  const out = [];
  const day = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  if (!Number.isFinite(day.getTime()) || !Number.isFinite(last.getTime()) || start > end) return out;
  while (day <= last && out.length < 5000) {
    if (day.getUTCDay() !== 0 && day.getUTCDay() !== 6) out.push(day.toISOString().slice(0, 10));
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return out;
}

const dateLabel = (date) => date ? date.slice(5) : '';
const calendarLabel = (timestamp, start, end) => {
  const date = new Date(timestamp).toISOString().slice(0, 10);
  return start.slice(0, 4) !== end.slice(0, 4) ? date.slice(0, 7) : dateLabel(date);
};
const numberLabel = (n) => Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });

export default function Market({ start, end, focused }) {
  const [selected, setSelected] = useState([]);
  const [targetSymbol, setTargetSymbol] = useState('');
  const [imports, setImports] = useState({});
  const [importSource, setImportSource] = useState('');
  const [adjustment, setAdjustment] = useState('');
  const [customAdjustment, setCustomAdjustment] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const fileRef = useRef(null);

  const sourceSymbol = selected.includes(targetSymbol) ? targetSymbol : selected[0];
  const dataFor = (symbol) => imports[symbol]?.rows ?? packagedRows(prices[symbol].data);
  const importReady = Boolean(sourceSymbol && importSource.trim() && adjustment && (adjustment !== 'other' || customAdjustment.trim()));
  const hasAnyData = selected.some((symbol) => dataFor(symbol).length > 0);
  const packagedHasData = symbols.some((symbol) => packagedRows(prices[symbol].data).length > 0);

  const chart = useMemo(() => {
    if (!selected.length || !hasAnyData) return [];
    const dates = weekdaysBetween(start, end);
    const values = Object.fromEntries(selected.map((symbol) => [symbol, new Map(dataFor(symbol).map((row) => [row.date, row.close]))]));
    const inRangeSymbols = selected.filter((symbol) => dates.some((date) => values[symbol].has(date)));
    const compareSymbols = inRangeSymbols.length === 2 ? inRangeSymbols : inRangeSymbols.slice(0, 1);
    const firstCommon = compareSymbols.length > 1
      ? dates.find((date) => compareSymbols.every((symbol) => values[symbol].has(date)))
      : null;
    const base = firstCommon ? Object.fromEntries(compareSymbols.map((symbol) => [symbol, values[symbol].get(firstCommon)])) : {};
    return dates.map((date) => {
      const point = { date, x: Date.parse(`${date}T00:00:00Z`) };
      compareSymbols.forEach((symbol) => {
        const value = values[symbol].get(date);
        point[symbol] = value == null ? null : firstCommon ? (value / base[symbol]) * 100 : value;
      });
      return point;
    });
  }, [selected, imports, start, end, hasAnyData]);

  const setSymbol = (symbol) => {
    setError('');
    setNotice('');
    setSelected((current) => current.includes(symbol)
      ? current.filter((item) => item !== symbol)
      : current.length < 2 ? [...current, symbol] : current);
  };

  const onFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !sourceSymbol) return;
    setError('');
    setNotice('');
    try {
      const rows = csvRows(await file.text());
      if (sourceSymbol === 'SNDK' && rows[0].date < SNDK_FIRST_DAY) {
        throw new Error('SNDK 仅接受 2025-02-24 及之后的独立上市行情。');
      }
      const label = adjustment === 'other' ? customAdjustment.trim() : adjustment === 'split' ? '拆股调整，现金分红不再投资' : '未作拆股调整，现金分红不再投资';
      setImports((current) => ({ ...current, [sourceSymbol]: { rows, source: importSource.trim(), adjustment: label, file: file.name } }));
      setNotice(`${sourceSymbol} 已在本页载入 ${rows.length} 行；关闭或刷新页面后数据会清除。`);
      if (fileRef.current) fileRef.current.value = '';
    } catch (e) {
      setError(e.message || '无法读取该 CSV。');
    }
  };

  const availableSymbols = selected.filter((symbol) => chart.some((point) => point[symbol] != null));
  const firstCommon = availableSymbols.length > 1
    ? chart.find((point) => availableSymbols.every((symbol) => point[symbol] != null))?.date
    : null;
  const comparable = availableSymbols.length < 2 || Boolean(firstCommon);
  const displayedSymbols = firstCommon ? availableSymbols : availableSymbols.slice(0, 1);
  const hasInRangeData = availableSymbols.length > 0;
  const hasRange = start && end;

  return (
    <section className="market-panel" aria-labelledby="market-title">
      <header className="market-heading">
        <div>
          <h2 id="market-title">同期行情</h2>
          <p className="market-period">{hasRange ? `${start} — ${end}` : '未设置报告日期范围'}</p>
        </div>
        <span className="market-count" aria-live="polite">{selected.length}/2</span>
        {selected.length > 0 && <button type="button" className="market-reset-selection" onClick={() => { setSelected([]); setTargetSymbol(''); setError(''); setNotice(''); }}>重置选择</button>}
      </header>

      <div className="market-symbols" role="group" aria-label="选择行情标的，最多两个">
        {symbols.map((symbol) => {
          const item = prices[symbol];
          const active = selected.includes(symbol);
          return <button key={symbol} type="button" disabled={selected.length === 2 && !active} className={`market-symbol${active ? ' is-selected' : ''}${selected.length === 2 && !active ? ' is-at-limit' : ''}`} aria-pressed={active} onClick={() => setSymbol(symbol)} style={{ '--symbol-color': colors[Math.max(0, selected.indexOf(symbol)) % colors.length] }}>
            <span className="market-check" aria-hidden="true">{active ? '✓' : ''}</span><span>{symbol}</span><span className="market-kind">{item.kind} · {item.unit}</span>
          </button>;
        })}
      </div>

      {!selected.length ? <div className="market-empty">选择 1–2 个标的查看对应日期区间。{packagedHasData ? '可用行情将按日期显示。' : '内置行情尚无可再分发数据。'}</div> : <>
        <div className="market-chart-wrap" aria-label="所选标的同期行情图">
          {hasInRangeData && hasRange && comparable ? <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart} margin={{ top: 14, right: 8, bottom: 2, left: 0 }}>
              <CartesianGrid stroke="#243346" strokeDasharray="2 4" vertical={false} />
              <XAxis dataKey="x" type="number" scale="time" domain={[Date.parse(`${start}T00:00:00Z`), Date.parse(`${end}T00:00:00Z`)]} tickFormatter={(date) => calendarLabel(date, start, end)} minTickGap={28} tick={{ fill: '#91a1b5', fontSize: 10 }} axisLine={{ stroke: '#35465b' }} tickLine={false} />
              <YAxis width={48} tickFormatter={numberLabel} tick={{ fill: '#91a1b5', fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} />
              <Tooltip labelFormatter={(label) => new Date(label).toISOString().slice(0, 10)} formatter={(value, name) => [value == null ? '缺失' : `${numberLabel(value)}${firstCommon ? '' : ` ${prices[name].unit}`}`, name]} contentStyle={{ background: '#111f31', border: '1px solid #35465b', borderRadius: 6, color: '#e7edf5', fontSize: 12 }} />
              {focused?.date && focused.date >= start && focused.date <= end ? <ReferenceLine x={Date.parse(`${focused.date}T00:00:00Z`)} stroke="#dbe6f2" strokeDasharray="3 4" label={{ value: '焦点', fill: '#dbe6f2', fontSize: 10, position: 'insideTopRight' }} /> : null}
              {displayedSymbols.map((symbol) => <Line key={symbol} type="linear" dataKey={symbol} name={symbol} stroke={colors[Math.max(0, selected.indexOf(symbol)) % colors.length]} strokeWidth={2} dot={false} activeDot={{ r: 3 }} connectNulls={false} isAnimationActive={false} />)}
            </LineChart>
          </ResponsiveContainer> : <div className="market-chart-empty">{!hasRange ? '报告日期范围不可用，无法绘制区间行情。' : !hasInRangeData ? '该日期区间暂无可绘制的行情。' : '两项标的没有共同有值日期，无法比较。'}</div>}
        </div>

        {firstCommon && <p className="market-chart-note">两项标的均从首个共同有值日期 {firstCommon} 归一为 100；无共同交易日时不绘制比较线。缺失日期不补值。</p>}
        {displayedSymbols.length === 1 && hasInRangeData && <p className="market-chart-note">纵轴保留 {prices[displayedSymbols[0]].unit} 原始数值；缺失交易日断线，不前向填充。</p>}
        <p className="market-chart-note">同期行情仅用于时间对照，不表示事件导致价格变化。</p>

        <div className="market-sources">
          {selected.map((symbol) => {
            const item = prices[symbol];
            const imported = imports[symbol];
            const importedRange = imported?.rows?.length ? `${imported.rows[0].date}–${imported.rows[imported.rows.length - 1].date} · 最新 ${numberLabel(imported.rows[imported.rows.length - 1].close)} ${item.unit}` : '';
            return <div className="market-source-row" key={symbol}>
              <div className="market-source-copy"><strong>{symbol}</strong><span>{imported ? `本页 CSV · ${imported.source} · ${imported.adjustment}${importedRange ? ` · ${importedRange}` : ''}` : item.gap}</span></div>
              <a href={item.source} target="_blank" rel="noreferrer">官方历史 ↗</a>
            </div>;
          })}
        </div>

        <details className="market-import">
          <summary>本地导入日线 CSV</summary>
          <div className="market-import-body">
            {selected.length > 1 && <label>导入到<select value={sourceSymbol} onChange={(e) => setTargetSymbol(e.target.value)}>{selected.map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}</select></label>}
            <label>数据来源（名称或网址）
              <input value={importSource} onChange={(e) => setImportSource(e.target.value)} placeholder="例如：交易所历史数据" />
            </label>
            <label>收盘价口径
              <select value={adjustment} onChange={(e) => setAdjustment(e.target.value)}>
              <option value="">请选择</option><option value="split">拆股调整</option><option value="raw">未作拆股调整</option><option value="other">其他（填写说明）</option>
              </select>
            </label>
            {adjustment === 'other' && <label>调整说明<input value={customAdjustment} onChange={(e) => setCustomAdjustment(e.target.value)} placeholder="说明拆股和分红处理方式" /></label>}
            <label className={`market-file-label${!importReady ? ' is-disabled' : ''}`}>
              选择 {sourceSymbol} CSV
              <input ref={fileRef} type="file" accept=".csv,text/csv" disabled={!importReady} onChange={onFile} />
            </label>
            <p className="market-csv-help">格式：<code>date,close</code>；日期须为 YYYY-MM-DD，按日期递增，只含工作日且收盘价为正数。内容仅在本页处理，不会上传。SNDK 从 2025-02-24 起。</p>
            {imports[sourceSymbol] && <button className="market-reset" type="button" onClick={() => { setImports((current) => { const next = { ...current }; delete next[sourceSymbol]; return next; }); setNotice(`${sourceSymbol} 的本页导入数据已清除。`); }}>清除 {sourceSymbol} 导入数据</button>}
            {error && <p className="market-error" role="alert">{error}</p>}
            {notice && <p className="market-notice" role="status">{notice}</p>}
          </div>
        </details>
      </>}
    </section>
  );
}
