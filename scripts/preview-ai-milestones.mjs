import { createServer } from 'node:http';
import { realpath, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HOST = '127.0.0.1';
const PORT = 4287;
const API_PATH = '/__local/market.json';
const SYMBOLS = new Set(['SOX', 'SMH', 'MU', 'NVDA', 'SNDK', 'ASML', 'LITE', 'BUG', 'IGV']);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = await realpath(path.join(ROOT, 'dist'));
const PRIVATE_FILE = process.env.AIM_MARKET_FILE;

if (!PRIVATE_FILE || !path.isAbsolute(PRIVATE_FILE)) {
  throw new Error('AIM_MARKET_FILE must be set to an absolute path outside the repository.');
}
const resolvedPrivateFile = await realpath(PRIVATE_FILE);
if (isInside(ROOT, resolvedPrivateFile)) {
  throw new Error('AIM_MARKET_FILE must resolve outside the repository.');
}
const privateStat = await stat(resolvedPrivateFile);
if (!privateStat.isFile() || (privateStat.mode & 0o077) !== 0) {
  throw new Error('AIM_MARKET_FILE must be a regular file with owner-only permissions.');
}
const privateQuotes = validateMarket(JSON.parse(await readFile(resolvedPrivateFile, 'utf8')));

function isInside(parent, target) {
  const rel = path.relative(parent, target);
  return rel === '' || (!rel.startsWith(`..${path.sep}`) && rel !== '..' && !path.isAbsolute(rel));
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateMarket(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid private market schema.');
  const result = Object.create(null);
  for (const [symbol, quote] of Object.entries(input)) {
    if (!SYMBOLS.has(symbol) || !quote || typeof quote !== 'object' || Array.isArray(quote)) throw new Error('Invalid private market symbol.');
    if (Object.keys(quote).some((key) => !['source', 'adjustment', 'data'].includes(key))) throw new Error('Invalid private market quote fields.');
    if (typeof quote.source !== 'string' || !quote.source.trim() || quote.source.length > 2000 || typeof quote.adjustment !== 'string' || !quote.adjustment.trim() || quote.adjustment.length > 2000 || !Array.isArray(quote.data)) {
      throw new Error('Invalid private market quote schema.');
    }
    try {
      const sourceUrl = new URL(quote.source);
      if (sourceUrl.username || sourceUrl.password) throw new Error('Private market source must not contain credentials.');
    } catch (error) {
      if (error?.message === 'Private market source must not contain credentials.') throw error;
      // Source labels are allowed alongside URLs; they remain plain text in the response.
    }
    if (quote.data.length > 10000) throw new Error('Private market quote has too many rows.');
    let previous = '';
    const data = quote.data.map((row) => {
      if (!Array.isArray(row) || row.length !== 5) throw new Error('Invalid private market row.');
      const [date, open, high, low, close] = row;
      const parsed = new Date(`${date}T00:00:00Z`);
      if (!validDate(date) || date <= previous || date === '2025-01-20' || parsed.getUTCDay() === 0 || parsed.getUTCDay() === 6) {
        throw new Error('Invalid private market date sequence.');
      }
      if (symbol === 'SNDK' && date < '2025-02-24') throw new Error('SNDK data starts before 2025-02-24.');
      if ([open, high, low, close].some((value) => typeof value !== 'number' || !Number.isFinite(value) || value <= 0) ||
          high < Math.max(open, close, low) || low > Math.min(open, close)) {
        throw new Error('Invalid private market OHLC values.');
      }
      previous = date;
      return [date, open, high, low, close];
    });
    result[symbol] = { source: quote.source, adjustment: quote.adjustment, data };
  }
  return result;
}

function commonHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'none'");
}

function sameOriginFetch(req) {
  if (req.headers['sec-fetch-site'] !== 'same-origin' || req.headers['sec-fetch-mode'] !== 'cors' || req.headers['sec-fetch-dest'] !== 'empty') return false;
  const origin = req.headers.origin;
  if (origin && origin !== `http://${HOST}:${PORT}`) return false;
  if (req.headers.authorization || req.headers.cookie || req.headers['proxy-authorization']) return false;
  return true;
}

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'], ['.mjs', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'], ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'], ['.ico', 'image/x-icon'],
  ['.woff', 'font/woff'], ['.woff2', 'font/woff2'], ['.ttf', 'font/ttf'], ['.wasm', 'application/wasm'],
]);

async function staticFile(requestPath) {
  let decoded;
  try { decoded = decodeURIComponent(requestPath); } catch { return null; }
  if (decoded.includes('\0') || decoded.includes('\\')) return null;
  const relative = decoded.replace(/^\/+/, '');
  let candidate = path.resolve(DIST, relative || 'index.html');
  if (!isInside(DIST, candidate)) return null;
  try {
    let resolved = await realpath(candidate);
    if (!isInside(DIST, resolved)) return null;
    let info = await stat(resolved);
    if (info.isDirectory()) {
      candidate = path.join(resolved, 'index.html');
      resolved = await realpath(candidate);
      if (!isInside(DIST, resolved)) return null;
      info = await stat(resolved);
    }
    if (!info.isFile()) return null;
    return { file: resolved, body: await readFile(resolved) };
  } catch (error) {
    if (error?.code !== 'ENOENT' && error?.code !== 'ENOTDIR') throw error;
    return null;
  }
}

const server = createServer(async (req, res) => {
  commonHeaders(res);
  if (req.headers.host !== `${HOST}:${PORT}`) {
    res.writeHead(421).end();
    return;
  }
  const rawPath = String(req.url ?? '').split('?', 1)[0];
  let decodedPath;
  try { decodedPath = decodeURIComponent(rawPath); } catch { res.writeHead(400).end(); return; }
  if (decodedPath.includes('\\') || decodedPath.includes('\0') || decodedPath.split('/').some((part) => part === '.' || part === '..')) {
    res.writeHead(400).end();
    return;
  }
  let url;
  try { url = new URL(req.url, `http://${HOST}:${PORT}`); } catch { res.writeHead(400).end(); return; }
  if (url.pathname === API_PATH) {
    if (req.method !== 'GET' || url.search || !sameOriginFetch(req)) {
      res.writeHead(403, { 'Cache-Control': 'no-store' }).end();
      return;
    }
    const body = JSON.stringify(privateQuotes);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) });
    res.end(body);
    return;
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }).end(); return; }
  let found = await staticFile(url.pathname);
  if (!found && !path.posix.extname(url.pathname)) found = await staticFile('/index.html');
  if (!found) { res.writeHead(404).end(); return; }
  const type = MIME.get(path.extname(found.file).toLowerCase()) ?? 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': found.body.length });
  res.end(req.method === 'HEAD' ? undefined : found.body);
});

server.on('clientError', (_error, socket) => socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'));
server.listen(PORT, HOST, () => process.stdout.write(`AI milestones local preview listening on http://${HOST}:${PORT}\n`));
