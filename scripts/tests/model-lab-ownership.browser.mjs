// Run after npm run build. Uses the production bundle and Puppeteer's installed Chrome.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { preview } from 'vite';
import puppeteer from 'puppeteer';

const route = '/reports/2026-10-model-lab-network';
const anchor = '#model-lab-ownership';
const labs = await Promise.all(['openai', 'anthropic', 'deepmind', 'meta', 'xai', 'mistral'].map(async id => {
  const file = new URL('../../src' + route + '/ownership/' + id + '.json', import.meta.url);
  return JSON.parse(await readFile(file, 'utf8'));
}));
const server = await preview({ preview: { host: '127.0.0.1', port: 0, open: false } });
const url = new URL(route, server.resolvedUrls.local[0]).href;
let browser;
try {
  browser = await puppeteer.launch({ headless: true });
  for (const width of [1440, 375]) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setViewport({ width, height: width > 400 ? 1000 : 812 });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    const jump = await page.waitForSelector('a[href="' + anchor + '"]');
    await jump.click();
    await page.waitForFunction(selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return rect.top >= 0 && rect.top < 160;
    }, {}, anchor);
    for (const lab of labs) {
      await page.select('#ownership-company', lab.id);
      await page.waitForFunction(name => document.querySelector('#model-lab-ownership h3').textContent === name, {}, lab.name);
      assert.equal(await page.$eval('#ownership-disclosure', select => select.value),
        (lab.groups.find(group => group.rows.some(row => row.value !== null)) ?? lab.groups[0]).title); // first quantitative disclosure is the default
      const last = lab.groups.at(-1);
      await page.select('#ownership-disclosure', last.title);
      await page.waitForFunction(title => document.querySelector('.ownership-snapshot h4')?.textContent === title, {}, last.title);
      assert.equal(await page.$$eval('.ownership-snapshot', sections => sections.length), 1);
      await page.select('#ownership-disclosure', '');
      await page.waitForFunction(count => document.querySelectorAll('.ownership-snapshot').length === count, {}, lab.groups.length);
      const view = await page.$eval(anchor, section => ({
        rows: [...section.querySelectorAll('tbody tr')].map(tr => tr.querySelector('th').firstChild.textContent),
        bars: section.querySelectorAll('table .ownership-track').length,
        links: [...section.querySelectorAll('a')].map(a => a.href),
        clipped: [...section.querySelectorAll('table, th, td, select, a')].some(el => {
          const rect = el.getBoundingClientRect();
          return rect.width > 1 && (rect.left < -1 || rect.right > innerWidth + 1);
        }),
      }));
      const rows = lab.groups.flatMap(group => group.rows);
      assert.deepEqual(view.rows, rows.map(row => row.holder), lab.name);
      assert.equal(view.bars, rows.filter(row => row.value !== null).length, lab.name);
      assert.equal(view.clipped, false, lab.name + ' at width ' + width);
      for (const source of lab.sources) assert.ok(view.links.includes(source.url), source.title);
    }
    await page.select('#ownership-company', 'anthropic');
    const source = labs.find(lab => lab.id === 'anthropic').sources.find(s => s.url.includes('424b4.htm'));
    const sourceLink = await page.waitForSelector(anchor + ' a[href="' + source.url + '"]');
    // Observe the actual navigation request. Source hosts may restrict automated browsers.
    await page.setRequestInterception(true);
    page.on('request', request => {
      if (request.url().split('#')[0] === source.url.split('#')[0] && request.isNavigationRequest()) {
        return request.abort();
      }
      return request.continue();
    });
    const outgoing = page.waitForRequest(request => request.isNavigationRequest() && request.frame() === page.mainFrame()
      && request.url().split('#')[0] === source.url.split('#')[0]);
    await Promise.all([outgoing, sourceLink.click()]);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(width + 'px: route, ownership anchor, six filters, rows, bars, source navigation and viewport bounds passed.');
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.httpServer.close(resolve));
}
