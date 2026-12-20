import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../src/reports/2026-12-ai-milestones/', import.meta.url);
const [us, cn, prices] = await Promise.all(['us.json', 'cn.json', 'prices.json'].map(async (name) =>
  JSON.parse(await readFile(new URL(name, root), 'utf8'))));

const firstDate = '2022-11-30';
const lastDate = '2026-12-20';
const symbols = ['SOX', 'SMH', 'MU', 'NVDA', 'SNDK', 'ASML', 'LITE'];
const isDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

test('milestone data has valid, unique, sourced dates within the report coverage', () => {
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
  const newestDate = all.reduce((latest, event) => event.date > latest ? event.date : latest, firstDate);
  assert.ok(newestDate >= '2026-12-15', `timeline should have current 2026 coverage (latest: ${newestDate})`);
});

test('market series retain source and gap disclosure without fabricated packaged prices', () => {
  assert.ok(Object.keys(prices).length >= 2, 'market symbol list should not be empty');
  assert.deepEqual(Object.keys(prices), symbols, 'market choices should match the seven published symbols');
  for (const [symbol, item] of Object.entries(prices)) {
    assert.ok(item.name && item.kind && item.unit, `${symbol} needs identity and unit metadata`);
    assert.match(item.source, /^https:\/\//, `${symbol} needs an HTTPS source`);
    assert.ok(item.adjustment?.trim(), `${symbol} needs an adjustment policy`);
    assert.ok(Array.isArray(item.data), `${symbol}.data must be an array`);
    if (item.data.length === 0) assert.ok(item.gap?.trim(), `${symbol} needs a clear data gap note while no data is packaged`);
    let previous = '';
    for (const [index, row] of item.data.entries()) {
      const date = Array.isArray(row) ? row[0] : row?.date;
      const close = Array.isArray(row) ? Number(row[1]) : Number(row?.close);
      assert.ok(isDate(date), `${symbol} row ${index + 1} has invalid date`);
      assert.ok(date > previous, `${symbol} rows must be strictly increasing`);
      assert.ok(date >= firstDate && date <= lastDate, `${symbol} row lies outside the report date range`);
      assert.ok(Number.isFinite(close) && close > 0, `${symbol} row ${index + 1} needs a positive close`);
      previous = date;
    }
  }

  const sndk = prices.SNDK;
  assert.ok(sndk, 'SNDK must be represented in the market choices');
  assert.match(sndk.gap, /2025-02-24/);
  assert.match(sndk.adjustment, /不拼接前身/);
  assert.ok(sndk.data.every((row) => (Array.isArray(row) ? row[0] : row.date) >= '2025-02-24'));
});
