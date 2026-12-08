import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer';

const origin = new URL(process.env.MODEL_LAB_TEST_URL ?? 'http://127.0.0.1:4173').origin;
const report = '/reports/2026-10-model-lab-network';
const content = new URL('../../public/research-topics/model-lab-network/', import.meta.url);
const { diagrams } = JSON.parse(await readFile(new URL('diagram-manifest.json', content), 'utf8'));
const files = Object.values(diagrams).map(item => '/research-topics/model-lab-network/diagrams/' + item.file);
const viewports = [
  { width: 1440, height: 900 },
  { width: 834, height: 1194, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { width: 1194, height: 834, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
];

async function run(page, viewport) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(origin + report, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.ownership-chart-bars', { timeout: 12000 });
  // The filing-level ownership block sits inside section 3 (cap tables); scroll it into view first.
  await page.evaluate(() => document.querySelector('#model-lab-ownership').scrollIntoView({ block: 'start' }));
  await page.waitForSelector('.ownership-chart-bars', { visible: true });
  const chart = await page.evaluate(() => ({
    height: innerHeight,
    top: document.querySelector('.ownership-chart').getBoundingClientRect().top,
    bottom: document.querySelector('.ownership-chart-bars li').getBoundingClientRect().bottom,
    values: [...document.querySelectorAll('.ownership-chart-bars li strong')].map(el => el.textContent),
  }));
  assert.ok(chart.top < chart.height * .65 && chart.bottom < chart.height, JSON.stringify(chart));
  assert.deepEqual(chart.values, ['26%', 'about 27%', '47%']);
  const options = await page.evaluate(() => [...document.querySelectorAll('#ownership-company option')].map(el => [el.value, el.textContent]));
  assert.equal(options.length, 6);
  for (const [id, name] of options) {
    await page.select('#ownership-company', id);
    await page.waitForFunction(name => document.querySelector('#model-lab-ownership h3')?.textContent === name, {}, name);
    const count = await page.evaluate(() => document.querySelectorAll('.ownership-chart-bars .ownership-track').length);
    assert.ok(count > 0, 'a sourced quantitative default for ' + id);
  }
  await page.select('#ownership-company', 'openai');
  const control = '#ownership-disclosure';
  await page.waitForFunction(() => [...document.querySelectorAll('#ownership-disclosure option')].some(option => /public disclosure status/i.test(option.value)));
  const noShare = await page.evaluate(() => [...document.querySelectorAll('#ownership-disclosure option')].find(option => /public disclosure status/i.test(option.value)).value);
  await page.select(control, noShare);
  await page.waitForSelector('.ownership-chart-note', { visible: true });
  const missingBars = await page.evaluate(() => document.querySelectorAll('.ownership-chart-bars .ownership-track').length);
  assert.equal(missingBars, 0);
  await page.select(control, 'October 2025 recapitalization');
  if (process.env.MODEL_LAB_SCREENSHOTS) await page.screenshot({ path: `/tmp/model-lab-fixed-${viewport.width}-chart.png` });

  // Research notes (with their pre-rendered diagrams) live in the collapsed appendix.
  await page.evaluate(() => { const d = document.querySelector('.mln-appendix'); d.open = true; d.dispatchEvent(new Event('toggle')); });
  await page.waitForSelector('.model-lab-diagram img');
  const assets = await page.evaluate(() => [...document.querySelectorAll('.model-lab-diagram img')].map(el => ({ src: el.getAttribute('src'), alt: el.alt })));
  assert.deepEqual(assets.map(asset => asset.src), files);
  assert.ok(assets.every(asset => asset.alt.length > 20));
  assert.equal(await page.evaluate(() => document.querySelectorAll('pre .language-mermaid').length), 0);
  for (let i = 0; i < files.length; i++) {
    const selector = `.model-lab-diagram img[src="${files[i]}"]`;
    const image = await page.waitForSelector(selector, { visible: true });
    await image.evaluate(el => el.scrollIntoView({ block: 'start' }));
    await page.waitForFunction(selector => {
      const el = document.querySelector(selector);
      return el?.complete && el.naturalWidth > 100 && el.naturalHeight > 100;
    }, { timeout: 8000 }, selector);
    const rect = await image.evaluate(el => {
      const panel = el.closest('.model-lab-diagram');
      const scroller = el.parentElement;
      return {
        panel: panel.getBoundingClientRect().right,
        window: innerWidth,
        renderedWidth: el.getBoundingClientRect().width,
        originalWidth: el.naturalWidth,
        order: panel.querySelector('a').getAttribute('href'),
        scrolled: scroller.scrollWidth > scroller.clientWidth,
      };
    });
    assert.ok(rect.panel <= rect.window + 1, JSON.stringify(rect));
    assert.equal(rect.order, files[i]);
    if (rect.originalWidth > rect.window) assert.ok(rect.scrolled);
    const response = await fetch(origin + files[i]);
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type'), /^image\/svg\+xml/i);
    assert.match(await response.text(), /^<svg /);
  }
  const fit = await page.waitForSelector('.model-lab-diagram-caption button', { visible: true });
  await fit.click();
  assert.equal(await fit.evaluate(el => el.getAttribute('aria-pressed')), 'true');
  assert.ok(await fit.evaluate(el => {
    const scroll = el.closest('.model-lab-diagram').querySelector('.model-lab-diagram-scroll');
    return scroll.scrollWidth <= scroll.clientWidth + 1;
  }));
  if (process.env.MODEL_LAB_SCREENSHOTS) {
    await fit.evaluate(el => el.closest('.model-lab-diagram').scrollIntoView({ block: 'start' }));
    await page.screenshot({ path: `/tmp/model-lab-fixed-${viewport.width}-diagram.png` });
  }
  assert.equal(await page.evaluate(() => document.querySelectorAll('iframe').length), 0);
  await page.goto(origin + report + '#model-lab-ownership', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => Math.abs(document.querySelector('#model-lab-ownership')?.getBoundingClientRect().top ?? 99999) < 170);
  assert.deepEqual(errors, []);
}

const browser = await puppeteer.launch({ headless: true });
try {
  for (const viewport of viewports) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.setRequestInterception(true);
    page.on('request', request => new URL(request.url()).origin === origin ? request.continue() : request.abort());
    try {
      await run(page, viewport);
      console.log(`${viewport.width}×${viewport.height}: ownership filters, 5 SVG diagrams, direct anchor, no iframe, CDN blocked.`);
    } finally { await page.close(); }
  }
} finally { await browser.close(); }
