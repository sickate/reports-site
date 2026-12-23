import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { buildMarket } from '../src/reports/2026-12-ai-milestones/marketMath.js';

const root = new URL('../src/reports/2026-12-ai-milestones/', import.meta.url);
const [us, cn, prices, arr] = await Promise.all(['us.json', 'cn.json', 'prices.json', 'arr.json'].map(async (name) =>
  JSON.parse(await readFile(new URL(name, root), 'utf8'))));

const firstDate = '2022-11-30';
const lastDate = '2026-12-20';
const symbols = ['SOX', 'SMH', 'MU', 'NVDA', 'SNDK', 'ASML', 'LITE', 'BUG', 'IGV'];
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const rowDate = (row) => Array.isArray(row) ? row[0] : row?.date;
const rowClose = (row) => Number(Array.isArray(row) ? row[4] ?? row[1] : row?.close);
const assertPercentages = (actual, expected) => actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]) < 1e-9, `percentage ${index + 1} should be ${expected[index]}`));

test('timeline has valid, unique, sourced dates and required milestone anchors', () => {
  assert.ok(us.length > 0, 'US lane should contain milestones');
  assert.ok(cn.length > 0, 'China lane should contain milestones');
  const all = [...us, ...cn];
  const ids = new Set();
  for (const event of all) {
    assert.equal(event.region, us.includes(event) ? 'US' : 'CN');
    assert.equal(event.precision, 'day');
    assert.ok(isDate(event.date), `${event.id} has invalid date ${event.date}`);
    assert.ok(event.date >= firstDate && event.date <= lastDate, `${event.id} is outside report range`);
    assert.ok(event.id && !ids.has(event.id), `duplicate or missing id: ${event.id}`);
    ids.add(event.id);
    for (const field of ['company', 'title', 'type', 'status', 'change', 'evidence', 'sourceTitle']) {
      assert.equal(typeof event[field], 'string', `${event.id} needs ${field}`);
      assert.ok(event[field].trim(), `${event.id} has empty ${field}`);
    }
    assert.match(event.source, /^https:\/\//, `${event.id} source must be HTTPS`);
    assert.ok(new URL(event.source), `${event.id} source must be a URL`);
  }
  assert.equal(us[0].date, firstDate, 'US timeline should start at ChatGPT public launch');
  assert.ok(cn.some((event) => event.title === 'DeepSeek-R1' && event.date === '2025-01-20'), 'DeepSeek-R1 launch anchor should be present');
  const newestDate = all.reduce((latest, event) => event.date > latest ? event.date : latest, firstDate);
  assert.ok(newestDate >= '2026-12-15', `timeline should have current 2026 coverage (latest: ${newestDate})`);
});

test('market universe contains nine identified symbols', () => {
  assert.deepEqual(Object.keys(prices), symbols, 'market choices should match the nine published symbols');
  for (const [symbol, item] of Object.entries(prices)) {
    assert.ok(item.name && item.kind && item.unit, `${symbol} needs identity and unit metadata`);
    assert.match(item.source, /^https:\/\//, `${symbol} needs an HTTPS source`);
    assert.ok(item.adjustment?.trim(), `${symbol} needs an adjustment policy`);
    assert.ok(Array.isArray(item.data), `${symbol}.data must be an array`);
  }
  assert.match(prices.SNDK.adjustment, /不拼接前身/);
});

test('ARR records retain observed dates, CFO and SEC anchors, with no forecasts', () => {
  assert.ok(arr.length > 0);
  for (const item of arr) {
    assert.ok(['OpenAI', 'Anthropic'].includes(item.company), 'ARR company is in the published comparison');
    assert.ok(isDate(item.date) && isDate(item.periodStart) && isDate(item.periodEnd), `${item.company} has valid ARR dates`);
    assert.ok(item.periodStart <= item.periodEnd, `${item.company} ARR coverage is ordered`);
    assert.ok(Number.isFinite(item.value) && item.value > 0, `${item.company} ARR value is positive`);
    assert.ok(['reported', 'official'].includes(item.kind), `${item.company} ARR must be observed/reported, never forecast`);
    assert.match(item.source, /^https:\/\//);
    assert.ok(item.sourceTitle?.trim() && item.metric?.trim() && item.note?.trim());
    assert.ok(!/forecast|projection|預測|预测/i.test(`${item.metric} ${item.sourceTitle}`), `${item.company} forecast must not be plotted as observed ARR`);
  }
  const has = (company, predicate) => assert.ok(arr.some((item) => item.company === company && predicate(item)), `${company} required ARR anchor missing`);
  has('OpenAI', (x) => x.date === '2023-12-30' && x.value === 1.6 && x.qualifier === '>');
  has('OpenAI', (x) => x.date === '2026-01-18' && x.periodStart === '2023-01-01' && x.value === 2 && /CFO Sarah Friar/.test(x.sourceTitle));
  has('OpenAI', (x) => x.date === '2026-01-18' && x.periodStart === '2024-01-01' && x.value === 6 && /CFO Sarah Friar/.test(x.sourceTitle));
  has('OpenAI', (x) => x.date === '2026-01-18' && x.periodStart === '2025-01-01' && x.value === 20 && x.qualifier === '>' && /CFO Sarah Friar/.test(x.sourceTitle));
  has('Anthropic', (x) => x.date === '2026-11-19' && x.periodEnd === '2026-10-31' && x.value === 81 && x.source.includes('sec.gov'));
});

test('market builder computes every OHLC percentage against the first common close', () => {
  const result = buildMarket(['A', 'B'], {
    A: { unit: 'USD', data: [['2026-01-05', 9, 12, 8, 10], ['2026-01-06', 11, 14, 10, 12]] },
    B: { unit: 'USD', data: [['2026-01-05', 18, 22, 16, 20], ['2026-01-06', 20, 24, 18, 22]] },
  }, '2026-01-05', '2026-01-06');
  assert.equal(result.baseDate, '2026-01-05');
  assertPercentages(['pOpen', 'pHigh', 'pLow', 'pClose'].map((key) => result.series[0].bars[0][key]), [-10, 20, -20, 0]);
  assertPercentages(['pOpen', 'pHigh', 'pLow', 'pClose'].map((key) => result.series[1].bars[0][key]), [-10, 10, -20, 0]);
});

test('market builder clips multi-symbol series to shared dates and handles no overlap', () => {
  const quotes = {
    A: { data: [['2026-01-05', 10], ['2026-01-06', 11], ['2026-01-08', 13]] },
    B: { data: [['2026-01-06', 20], ['2026-01-07', 21], ['2026-01-08', 22]] },
  };
  const overlap = buildMarket(['A', 'B'], quotes, '2026-01-05', '2026-01-08');
  assert.equal(overlap.baseDate, '2026-01-06');
  assert.deepEqual(overlap.series.map((series) => series.bars.map((bar) => bar.date)), [['2026-01-06', '2026-01-08'], ['2026-01-06', '2026-01-07', '2026-01-08']]);
  const noOverlap = buildMarket(['A', 'B'], {
    A: { data: [['2026-01-05', 10]] }, B: { data: [['2026-01-06', 20]] },
  }, '2026-01-05', '2026-01-06');
  assert.equal(noOverlap.series.length, 1);
  assert.match(noOverlap.reason, /没有共同可见交易日/);
});

test('market builder accepts close-only rows, skips weekends and keeps holiday gaps', () => {
  const result = buildMarket(['A'], { A: { data: [['2025-01-08', 10], ['2025-01-10', 12], ['2025-01-13', 13]] } }, '2025-01-08', '2025-01-13');
  assert.deepEqual(result.series[0].bars.map((bar) => bar.date), ['2025-01-08', '2025-01-10', '2025-01-13']);
  assert.deepEqual(result.series[0].bars.map((bar) => [bar.pOpen, bar.pHigh, bar.pLow]), [[null, null, null], [null, null, null], [null, null, null]]);
  assertPercentages(result.series[0].bars.map((bar) => bar.pClose), [0, 20, 30]);
  assert.ok(!result.series[0].bars.some((bar) => bar.date === '2025-01-09' || bar.date === '2025-01-11' || bar.date === '2025-01-12'));
});

test('market builder aggregates weekly OHLC without filling non-trading sessions', () => {
  const result = buildMarket(['A'], { A: { data: [
    ['2025-01-06', 9, 12, 8, 10], ['2025-01-07', 11, 14, 10, 12],
    ['2025-01-10', 13, 15, 12, 14], ['2026-01-12', 15, 18, 14, 17],
  ] } }, '2025-01-05', '2026-01-12');
  assert.equal(result.weekly, true);
  assert.equal(result.baseDate, '2025-01-06');
  assert.deepEqual(result.series[0].bars.map(({ date, from, open, high, low, close }) => ({ date, from, open, high, low, close })), [
    { date: '2025-01-10', from: '2025-01-06', open: 9, high: 15, low: 8, close: 14 },
    { date: '2026-01-12', from: '2026-01-12', open: 15, high: 18, low: 14, close: 17 },
  ]);
});

const privateMarketPath = process.env.AIM_MARKET_FILE;
if (privateMarketPath) {
  let privateMarket;
  try {
    privateMarket = JSON.parse(await readFile(resolve(privateMarketPath), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (privateMarket) {
    test('private market preview has expected observed XNYS coverage, holidays, split adjustment, and no duplicates', () => {
      assert.deepEqual(Object.keys(privateMarket), symbols, 'private preview universe should match the nine public choices');
      for (const symbol of symbols) {
        const rows = privateMarket[symbol].data;
        const dates = rows.map(rowDate);
        assert.equal(new Set(dates).size, dates.length, `${symbol} has duplicate dates`);
        assert.deepEqual(dates, [...dates].sort(), `${symbol} dates are ascending`);
        assert.ok(dates.every(isDate), `${symbol} contains invalid dates`);
        assert.ok(rows.every((row) => Number.isFinite(rowClose(row)) && rowClose(row) > 0), `${symbol} contains invalid closes`);
        if (symbol === 'SNDK') {
          assert.equal(dates.length, 459, 'SNDK should cover its 2025-02-24 listing through 2026-12-18');
          assert.equal(dates[0], '2025-02-24');
        } else {
          assert.equal(dates.length, 1017, `${symbol} should have the expected XNYS sessions from 2022-11-30 through 2026-12-18`);
          assert.equal(dates[0], '2022-11-30');
        }
        assert.equal(dates.at(-1), '2026-12-18');
        assert.ok(!dates.includes('2025-01-09'), `${symbol} must omit the national day of mourning market closure`);
        assert.ok(!dates.includes('2025-01-20'), `${symbol} must omit the MLK Day market closure`);
      }

      const nvda = privateMarket.NVDA.data;
      const beforeSplit = nvda.find((row) => rowDate(row) === '2024-06-07');
      const afterSplit = nvda.find((row) => rowDate(row) === '2024-06-10');
      assert.ok(beforeSplit && afterSplit, 'NVDA split-adjacent sessions should both be present');
      const ratio = rowClose(beforeSplit) / rowClose(afterSplit);
      assert.ok(ratio > 0.5 && ratio < 2, 'NVDA historical closes should be on a consistent split-adjusted basis across the 2024-06-10 trading change');

      const smh = privateMarket.SMH.data;
      const beforeSmhSplit = smh.find((row) => rowDate(row) === '2023-05-04');
      const afterSmhSplit = smh.find((row) => rowDate(row) === '2023-05-05');
      assert.ok(beforeSmhSplit && afterSmhSplit, 'SMH split-adjacent sessions should both be present');
      const smhRatio = rowClose(beforeSmhSplit) / rowClose(afterSmhSplit);
      assert.ok(smhRatio > 0.5 && smhRatio < 2, 'SMH historical closes should be on a consistent split-adjusted basis across 2023-05-05');
    });
  }
}

test('all nine public OHLC series are normalized to 100 and end on the same session', async () => {
  const data = JSON.parse(await readFile(new URL('historical-returns.json', root), 'utf8'));
  assert.deepEqual(Object.keys(data).sort(), [...symbols].sort());
  for (const [symbol, item] of Object.entries(data)) {
    const rows = item.data;
    assert.equal(rows.length, symbol === 'SNDK' ? 459 : 1017);
    assert.equal(rows[0][0], symbol === 'SNDK' ? '2025-02-24' : firstDate);
    assert.equal(rows[0][4], 100);
    assert.equal(rows.at(-1)[0], '2026-12-18');
    rows.forEach(([date, open, high, low, close], index) => {
      assert.ok(isDate(date) && (!index || date > rows[index - 1][0]));
      assert.ok([open, high, low, close].every((v) => Number.isFinite(v) && v > 0));
      assert.ok(high >= Math.max(open, close) && low <= Math.min(open, close));
    });
  }
});

test('page source and public files do not name internal data sources', async () => {
  const { execFileSync } = await import('node:child_process');
  // Encoded so this file does not itself spell out the names it guards against.
  const decode = (list) => list.map((t) => Buffer.from(t, 'base64').toString('utf8'));
  const terms = decode(['aWNhcnVz', '55Sf5Lqn6KGM5oOF', '5bqT5YaF5bey5pyJ']);
  // Matched as whole words only: as a substring it also hits ordinary words.
  const wordTerms = decode(['QXJhbA==']);
  const paths = ['src', 'public', 'docs', 'scripts', ':(exclude)scripts/test-ai-milestones-data.mjs'];
  const grep = (flags, list) => {
    try {
      return execFileSync('git', ['grep', '-n', '-i', '-I', ...flags, ...list.flatMap((t) => ['-e', t]), '--', ...paths],
        { cwd: resolve(new URL('..', import.meta.url).pathname), encoding: 'utf8' }).trim();
    } catch (error) {
      if (error.status !== 1) throw error; // 1 = no match
      return '';
    }
  };
  const hits = [grep([], terms), grep(['-w'], wordTerms)].filter(Boolean).join('\n');
  assert.equal(hits, '', `internal source names found:\n${hits}`);
});
