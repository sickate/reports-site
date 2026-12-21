async (page) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const count = (selector) => page.locator(selector).count();
  const origin = new URL(page.url()).origin;
  const requests = [];
  page.setDefaultTimeout(2500);
  page.on('request', (request) => requests.push(request.url()));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(`${origin}/`);
  await page.locator('a[href="/reports/2026-12-ai-milestones"]').click();
  await page.locator('.aim-report').waitFor();
  await page.locator('.aim-chart-svg').waitFor();

  const privateTargets = requests.filter((url) => {
    const target = new URL(url);
    const hostname = target.hostname.toLowerCase();
    const isPrivate = hostname === 'localhost' || hostname === '::1' || /^127\./.test(hostname) || /^10\./.test(hostname) || /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
    return isPrivate && target.origin !== origin;
  });
  assert(!requests.some((url) => /(?:^|\/)__local\/market\.json(?:\?|$)/.test(new URL(url).pathname)), 'Public page requested the private local market-data endpoint');
  assert(privateTargets.length === 0, `Public page made requests to other private network addresses: ${JSON.stringify(privateTargets)}`);
  const publicRequests = requests.filter((url) => new URL(url).origin === origin);

  const symbols = page.locator('.market-symbol');
  assert(await symbols.count() === 9, `Expected 9 market symbols, got ${await symbols.count()}`);
  assert((await page.locator('.market-source-status').innerText()).includes('公开 CSV · 本地无可再分发行情'), 'Public bundle should disclose that no reusable market quotes are packaged');
  assert(await count('.aim-chart-svg .aim-stock-candle') === 0, 'Unselected public chart should not render market records');
  assert(await count('.aim-chart-svg .aim-zero-line') === 0, 'Unselected public chart should not render a synthetic zero guide');
  for (const symbol of await symbols.all()) {
    await symbol.click();
    assert(await count('.aim-chart-svg .aim-stock-candle') === 0, 'Public bundled data unexpectedly rendered market records');
    assert((await page.locator('.market-chart-note').allInnerTexts()).some((text) => text.includes('暂无行情数据')), 'Empty public series should state that no market data is available');
    await page.locator('.market-reset-selection').click();
  }

  await page.locator('.market-symbol').filter({ hasText: 'SOX' }).click();
  await page.locator('.market-import summary').click();
  await page.locator('.market-import input').nth(0).fill('Public QA in-memory CSV');
  await page.locator('.market-import select').selectOption('split');
  const csvInput = page.locator('.market-import input[type="file"]');
  const uploadCsv = async (csv, filename = 'public-qa.csv') => csvInput.evaluate((input, file) => {
    const data = new DataTransfer();
    data.items.add(new File([file.csv], file.name, { type: 'text/csv' }));
    Object.defineProperty(input, 'files', { configurable: true, value: data.files });
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, { csv, name: filename });
  await page.locator('.aim-yearbar button').filter({ hasText: '2025' }).click();
  const endGrip = page.locator('[data-testid="brush-end"]');
  await endGrip.focus();
  for (let i = 0; i < 5; i += 1) await page.keyboard.press('Shift+ArrowLeft');
  const windowText = await page.locator('.aim-window-range').innerText();
  const windowMatch = windowText.match(/^(\d{4}-\d{2}-\d{2}) — (\d{4}-\d{2}-\d{2})$/);
  assert(windowMatch && Date.parse(`${windowMatch[2]}T00:00:00Z`) - Date.parse(`${windowMatch[1]}T00:00:00Z`) < 250 * 86400000, `Brush did not narrow 2025 to a daily chart window: ${windowText}`);
  await uploadCsv('date,close\n2025-03-03,100\n2025-03-04,102\n2025-03-05,101');
  await page.locator('.market-notice').waitFor();
  assert((await page.locator('.market-notice').innerText()).includes('已在本页载入 3 行'), 'Close-only CSV should load in memory');
  assert(await count('.aim-chart-svg .aim-stock-line') > 0 && await count('.aim-chart-svg circle.aim-stock-candle') === 3, 'Close-only imports should render a line and three point markers');
  assert(await count('.aim-chart-svg .aim-stock-candle rect') === 0 && await count('.aim-chart-svg .aim-stock-candle line') === 0, 'Close-only data must not render synthetic candle bodies or wicks');
  const closePoint = page.locator('.aim-chart-svg circle.aim-stock-candle').first();
  await closePoint.hover();
  const closeTip = page.locator('.aim-chart-tooltip');
  await closeTip.waitFor();
  assert((await closeTip.innerText()).includes('仅收盘价'), 'Close-only tooltip should identify the data as close-only');
  assert((await closeTip.innerText()).includes('OHLC：— / — / — / 100'), 'Close-only tooltip must leave missing OHLC fields blank');
  await page.locator('.market-sources-details summary').click();
  assert((await page.locator('.market-source-row').innerText()).includes('Public QA in-memory CSV'), 'Imported source label should be shown for the selected symbol');

  await uploadCsv('date,open,high,low,close\n2025-03-03,100,104,99,102\n2025-03-04,102,105,101,103', 'ohlc.csv');
  await page.waitForFunction(() => document.querySelector('.market-notice')?.textContent.includes('已在本页载入 2 行'));
  assert(await count('.aim-chart-svg g.aim-stock-candle') === 2, 'OHLC import should render two candle groups');
  assert(await count('.aim-chart-svg g.aim-stock-candle rect') === 2 && await count('.aim-chart-svg g.aim-stock-candle line') === 2, 'OHLC import should render candle bodies and wicks');
  await page.locator('.aim-chart-svg g.aim-stock-candle rect').first().hover();
  await closeTip.waitFor();
  assert((await closeTip.innerText()).includes('OHLC：100 / 104 / 99 / 102'), 'OHLC tooltip should expose the imported OHLC values');

  await uploadCsv('date,close\n2025-01-20,100', 'market-holiday.csv');
  await page.waitForFunction(() => document.querySelector('.market-error')?.textContent.includes('2025-01-20 为美国市场休市日'));
  assert((await page.locator('.market-error').innerText()).includes('2025-01-20 为美国市场休市日'), 'CSV importer should reject the US market holiday 2025-01-20');
  await page.locator('.market-reset-selection').click();
  await page.locator('.market-symbol').filter({ hasText: 'SNDK' }).click();
  await page.locator('.market-import summary').click();
  await page.locator('.market-import input').nth(0).fill('Public QA early SNDK CSV');
  await page.locator('.market-import select').selectOption('split');
  await uploadCsv('date,close\n2025-02-21,100', 'early-sndk.csv');
  await page.waitForFunction(() => document.querySelector('.market-error')?.textContent.includes('SNDK 仅接受 2025-02-24 及之后'));
  assert((await page.locator('.market-error').innerText()).includes('SNDK 仅接受 2025-02-24 及之后'), 'CSV importer should reject SNDK data before its first independent listing day');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('.aim-yearbar button').filter({ hasText: '全部' }).click();
  const dimensions = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert(dimensions.scrollWidth <= dimensions.width, `390px viewport has horizontal overflow: ${JSON.stringify(dimensions)}`);
  const tickLayout = await page.locator('.aim-chart-svg .aim-axis').evaluateAll((nodes) => nodes.map((node) => {
    const rect = node.getBoundingClientRect();
    return { text: node.textContent.trim(), left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom };
  }).filter((rect) => /^\d{4}$/.test(rect.text)));
  const xTicks = tickLayout.filter((tick) => /^\d{4}$/.test(tick.text)).sort((a, b) => a.left - b.left);
  assert(xTicks.length > 1, 'Expected mobile chart year ticks to inspect');
  for (let i = 1; i < xTicks.length; i += 1) assert(xTicks[i - 1].right <= xTicks[i].left + 1, `Mobile year tick labels overlap: ${xTicks[i - 1].text} and ${xTicks[i].text}`);

  return {
    origin,
    publicRequestsChecked: publicRequests.length,
    bundledPublicMarketData: 'none detected across all 9 symbols',
    csv: { closeOnly: { records: 3, renderedAs: 'line + points', syntheticCandles: false, sourceLabel: true }, ohlc: { records: 2, renderedAs: 'real OHLC candles', tooltip: true } },
    rejectedCsv: ['2025-01-20 US market holiday', 'SNDK before 2025-02-24'],
    mobile: { ...dimensions, yearTicks: xTicks.map((tick) => tick.text), noTickOverlap: true },
  };
}
