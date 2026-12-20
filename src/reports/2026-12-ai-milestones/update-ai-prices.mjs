#!/usr/bin/env node

/**
 * Import a local, rights-cleared daily close CSV into prices.json.
 * Expected CSV columns: date,close (ISO date and positive numeric close).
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

CSV format (header required): date,close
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
  if (lines.length < 2 || lines[0].trim().toLowerCase() !== 'date,close') {
    throw new Error('CSV must have the exact header: date,close');
  }
  const lowerBound = symbolStarts[symbol] ?? startDate;
  const rows = lines.slice(1).map((line, index) => {
    const parts = line.split(',');
    if (parts.length !== 2) throw new Error(`CSV line ${index + 2}: expected date,close`);
    const date = parts[0].trim();
    const close = Number(parts[1].trim());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) {
      throw new Error(`CSV line ${index + 2}: invalid ISO date`);
    }
    if (date < lowerBound || date > latestAllowed) throw new Error(`CSV line ${index + 2}: date outside ${lowerBound}..${latestAllowed}`);
    if (!Number.isFinite(close) || close <= 0) throw new Error(`CSV line ${index + 2}: close must be a positive number`);
    return [date, close];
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
  const jsonKeys = ['SOX', 'SMH', 'MU', 'NVDA', 'SNDK', 'ASML', 'LITE'];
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
