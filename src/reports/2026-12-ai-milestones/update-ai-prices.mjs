#!/usr/bin/env node

/**
 * Import a local, rights-cleared daily close or OHLC CSV into prices.json.
 * CSV columns: date,close or date,open,high,low,close (positive numbers).
 * This command never fetches data. The caller must verify redistribution rights.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(here, 'prices.json');
const startDate = '2022-11-30';
const latestAllowed = '2026-12-20';
const symbolStarts = { SNDK: '2025-02-24' };

function usage() {
  console.log(`Usage:
  node src/reports/2026-12-ai-milestones/update-ai-prices.mjs \\
    --symbol NVDA --csv /local/path/closes.csv --latest YYYY-MM-DD \\
    --source https://provider.example/data --license https://provider.example/terms \\
    --adjustment "拆股调整，不含现金分红再投资" --rights-confirmed

CSV formats (header required): date,close OR date,open,high,low,close
Dates must be ordered, unique ISO dates from 2022-11-30 through 2026-12-20.
SNDK starts 2025-02-24. No missing dates are filled. The latest row must match
--latest. Use only if the linked license explicitly allows public display and
redistribution of the submitted historical data. This tool does not verify rights.`);
}

function argsFrom(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (key === '--rights-confirmed') {
      args.rightsConfirmed = true;
      continue;
    }
    if (!key.startsWith('--') || i + 1 >= argv.length) throw new Error(`Invalid argument: ${key}`);
    args[key.slice(2)] = argv[++i];
  }
  return args;
}

function validUrl(value, label) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${label} must be a valid URL`); }
  if (url.protocol !== 'https:') throw new Error(`${label} must use https`);
  return url.href;
}

function parseCsv(csv, symbol, latest) {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) throw new Error('CSV must have a header and at least one row');
  const header = lines[0].split(',').map((part) => part.trim().toLowerCase());
  const closeOnly = header.length === 2 && header[0] === 'date' && header[1] === 'close';
  const hasOHLC = header.length === 5 && header.join(',') === 'date,open,high,low,close';
  if (!closeOnly && !hasOHLC) throw new Error('CSV header must be date,close or date,open,high,low,close');
  const lowerBound = symbolStarts[symbol] ?? startDate;
  const rows = lines.slice(1).map((line, index) => {
    const parts = line.split(',').map((part) => part.trim());
    if (parts.length !== header.length) throw new Error(`CSV line ${index + 2}: field count does not match header`);
    const date = parts[0];
    if (date === '2025-01-20') throw new Error(`CSV line ${index + 2}: 2025-01-20 was a US market holiday`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) {
      throw new Error(`CSV line ${index + 2}: invalid ISO date`);
    }
    if (date < lowerBound || date > latestAllowed) throw new Error(`CSV line ${index + 2}: date outside ${lowerBound}..${latestAllowed}`);
    const values = parts.slice(1).map(Number);
    if (values.some((value) => !Number.isFinite(value) || value <= 0)) throw new Error(`CSV line ${index + 2}: prices must be positive numbers`);
    if (hasOHLC) {
      const [open, high, low, close] = values;
      if (high < Math.max(open, close, low) || low > Math.min(open, close)) throw new Error(`CSV line ${index + 2}: inconsistent OHLC values`);
    }
    return [date, ...values];
  });
  for (let i = 1; i < rows.length; i += 1) {
    if (rows[i][0] <= rows[i - 1][0]) throw new Error('CSV dates must be strictly increasing and unique');
  }
  if (rows[0]?.[0] !== lowerBound) throw new Error(`First row must be ${lowerBound}`);
  if (rows.at(-1)?.[0] !== latest) throw new Error(`Final row must match --latest (${latest})`);
  return rows;
}

if (process.argv.includes('--help') || process.argv.length === 2) {
  usage();
  process.exit(0);
}

try {
  const args = argsFrom(process.argv.slice(2));
  const symbol = String(args.symbol ?? '').toUpperCase();
  const jsonKeys = ['SOX', 'SMH', 'MU', 'NVDA', 'SNDK', 'ASML', 'LITE', 'BUG', 'IGV'];
  if (!jsonKeys.includes(symbol)) throw new Error(`Unsupported --symbol; choose ${jsonKeys.join(', ')}`);
  if (!args.rightsConfirmed) throw new Error('Pass --rights-confirmed only after verifying the license allows public redistribution');
  if (!args.csv || !fs.existsSync(args.csv)) throw new Error('--csv must point to a readable local file');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(args.latest ?? '') || args.latest > latestAllowed) throw new Error(`--latest must be an ISO date no later than ${latestAllowed}`);
  if (!args.adjustment?.trim()) throw new Error('--adjustment is required; state split and dividend treatment');
  const source = validUrl(args.source, '--source');
  const license = validUrl(args.license, '--license');
  const data = parseCsv(fs.readFileSync(args.csv, 'utf8'), symbol, args.latest);
  const prices = JSON.parse(fs.readFileSync(output, 'utf8'));
  prices[symbol] = {
    ...prices[symbol],
    source,
    adjustment: `${args.adjustment.trim()}；再分发许可依据：${license}`,
    gap: '',
    data,
  };
  fs.writeFileSync(output, `${JSON.stringify(prices, null, 2)}\n`);
  console.log(`Imported ${data.length} rows for ${symbol}; license evidence: ${license}`);
} catch (error) {
  console.error(`Import stopped: ${error.message}`);
  process.exitCode = 1;
}
