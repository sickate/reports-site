async (page) => {
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const count = (selector) => page.locator(selector).count();
  const clickText = async (selector, text) => page.locator(selector).filter({ hasText: text }).first().click();
  const visibleCount = async () => {
    const label = await page.locator('.aim-result-count').innerText();
    const match = label.match(/^(\d+) 条记录$/);
    assert(match, `Unexpected result count: ${label}`);
    const visible = Number(match[1]);
    const rows = await count('.aim-event');
    assert(visible === rows, `Displayed count ${visible} differs from ${rows} visible events`);
    return visible;
  };
  const openFromHome = async (origin) => {
    await page.goto(`${origin}/`);
    await page.locator('a[href="/reports/2026-12-ai-milestones"]').click();
    await page.locator('.aim-report').waitFor();
    await page.locator('.aim-chart-svg').waitFor();
  };
  const range = async () => {
    const text = await page.locator('.aim-window-range').innerText();
    const match = text.match(/^(\d{4}-\d{2}-\d{2}) — (\d{4}-\d{2}-\d{2})$/);
    assert(match, `Unexpected date window: ${text}`);
    return { start: match[1], end: match[2] };
  };
  const assertBounds = ({ start, end }) => {
    assert(start >= '2022-11-30' && end <= '2026-12-20' && start < end, `Date window is out of bounds: ${start} — ${end}`);
  };
  const dragMouse = async (locator, dx) => {
    await locator.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'center' }));
    const box = await locator.boundingBox();
    assert(box, 'Mouse drag target is not visible');
    const edgeInset = await locator.getAttribute('data-testid') === 'brush-start' ? 4 : await locator.getAttribute('data-testid') === 'brush-end' ? -4 : 0;
    const x = box.x + box.width / 2 + edgeInset;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 6 });
    await page.mouse.up();
  };
  const dragTouch = async (cdp, locator, dx) => {
    await locator.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'center' }));
    const box = await locator.boundingBox();
    assert(box, 'Touch drag target is not visible');
    const edgeInset = await locator.getAttribute('data-testid') === 'brush-start' ? 4 : await locator.getAttribute('data-testid') === 'brush-end' ? -4 : 0;
    const x = Math.round(box.x + box.width / 2 + edgeInset);
    const y = Math.round(box.y + box.height / 2);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] });
    for (let step = 1; step <= 6; step += 1) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: Math.round(x + dx * step / 6), y, id: 1 }] });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };

  const origin = new URL(page.url()).origin;
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openFromHome(origin);
  const baselineWindow = await range();
  const baselineRows = await visibleCount();
  assertBounds(baselineWindow);
  assert(await count('.market-symbol.is-selected') === 0, 'Private market should start with no selected symbols');
  assert(await count('.aim-chart-svg .aim-stock-candle') === 0 && await count('.aim-chart-svg .aim-zero-line') === 0, 'No-stock default should show neither market records nor a 0% guide');

  const startGrip = page.locator('[data-testid="brush-start"]');
  const endGrip = page.locator('[data-testid="brush-end"]');
  const pan = page.locator('[data-testid="brush-pan"]');
  await dragMouse(startGrip, 42);
  const afterStart = await range();
  assertBounds(afterStart);
  assert(afterStart.start > baselineWindow.start && afterStart.end === baselineWindow.end, 'Dragging the start handle should move only the start date');
  await dragMouse(endGrip, -40);
  const afterEnd = await range();
  assertBounds(afterEnd);
  assert(afterEnd.end < afterStart.end && afterEnd.start === afterStart.start, 'Dragging the end handle should move only the end date');
  await dragMouse(pan, 32);
  const afterPan = await range();
  assertBounds(afterPan);
  assert(afterPan.start !== afterEnd.start && afterPan.end !== afterEnd.end, 'Dragging the selection should pan the date window');
  assert(await visibleCount() <= baselineRows, 'Narrowed date range should not add timeline rows');
  await startGrip.focus();
  await page.keyboard.press('ArrowLeft');
  const afterKeyboard = await range();
  assertBounds(afterKeyboard);
  assert(afterKeyboard.start < afterPan.start && afterKeyboard.end === afterPan.end, 'Left arrow should move the focused start handle by one day');
  await page.locator('.aim-yearbar button').filter({ hasText: '全部' }).click();
  assert(JSON.stringify(await range()) === JSON.stringify(baselineWindow), 'All-years button should restore the full date window');

  await clickText('.aim-issuers button', 'Anthropic');
  assert(await page.locator('.aim-issuers button[aria-pressed="true"]').innerText() === 'Anthropic', 'Anthropic issuer should become active');
  assert(await count('.aim-chart-svg .aim-arr-mark[aria-label*="Anthropic"]') > 0, 'Anthropic ARR markers should render');
  await clickText('.aim-issuers button', 'OpenAI');
  assert(await page.locator('.aim-issuers button[aria-pressed="true"]').innerText() === 'OpenAI', 'OpenAI issuer should become active');
  assert(await count('.aim-chart-svg .aim-arr-mark[aria-label*="OpenAI"]') > 0, 'OpenAI ARR markers should render');

  const marketButtons = page.locator('.market-symbol');
  await clickText('.market-symbol', 'BUG');
  await clickText('.market-symbol', 'IGV');
  assert(await count('.market-symbol.is-selected') === 2, 'BUG and IGV should both be selected');
  assert(await page.locator('.market-symbol:disabled').count() === await marketButtons.count() - 2, 'All remaining symbols should be disabled at the selection limit');
  assert(await count('.aim-chart-svg .aim-stock-candle') > 0, 'Selected BUG and IGV should render real market records');
  assert(await count('.aim-chart-svg .aim-zero-line') === 1, 'Real market series should render the 0% guide');
  const igvCandles = page.locator('.aim-chart-svg [aria-label^="IGV,"]');
  assert(await igvCandles.count() > 80, 'IGV should provide enough visible market records for a middle candle check');
  const firstCandle = igvCandles.nth(80);
  await firstCandle.locator('rect').hover({ timeout: 1500 });
  const candleTip = page.locator('.aim-chart-tooltip');
  await candleTip.waitFor();
  assert(/\d{4}-\d{2}-\d{2}/.test(await candleTip.innerText()), 'Market tooltip should show a trading date');
  const candleLabel = await firstCandle.getAttribute('aria-label');
  assert(candleLabel && /^(BUG|IGV)/.test(candleLabel), 'A rendered market record should identify BUG or IGV');
  assert((await candleTip.innerText()).includes('OHLC：') && (await candleTip.innerText()).includes('区间变化：'), 'Candle tooltip should expose OHLC and range-change fields');
  const marketCandles = await count('.aim-chart-svg .aim-stock-candle');
  const baseDateText = async () => {
    const notes = await page.locator('.market-chart-note').allInnerTexts();
    const note = notes.find((item) => item.includes('基准收盘日：'));
    assert(note, 'Market comparison should expose its base close date');
    return note.match(/基准收盘日：([^；]+)/)?.[1]?.trim();
  };
  const marketBaseBefore = await baseDateText();
  await dragMouse(page.locator('[data-testid="brush-start"]'), 28);
  const marketBaseAfter = await baseDateText();
  assert(marketBaseAfter && marketBaseAfter !== marketBaseBefore, 'Changing the brush while BUG and IGV are selected should change the market base date');
  await page.locator('.aim-yearbar button').filter({ hasText: '全部' }).click();
  await page.locator('.market-sources-details summary').click();
  assert(await count('.market-source-row') === 2, 'Both selected symbols should have source rows');
  await page.locator('.market-reset-selection').click();
  assert(await count('.market-symbol.is-selected') === 0, 'Market selection reset should clear both symbols');

  await clickText('.aim-regions button', '美国');
  const usRows = await visibleCount();
  assert(usRows > 0 && await page.locator('.aim-event .aim-region-name').evaluateAll((els) => els.every((el) => el.textContent.trim() === '美国')), 'US filter should show US events only');
  await page.locator('.aim-yearbar button').filter({ hasText: '2025' }).click();
  const yearRows = await visibleCount();
  assert(yearRows > 0 && await page.locator('.aim-event .aim-date button').evaluateAll((els) => els.every((el) => el.textContent.startsWith('2025.'))), 'Year filter should show 2025 events only');
  const typeSelect = page.locator('.aim-controls select').nth(1);
  await typeSelect.selectOption({ label: '多模态' });
  const typeRows = await visibleCount();
  const chosenType = await typeSelect.locator('option:checked').innerText();
  assert(typeRows > 0 && await page.locator('.aim-tag').evaluateAll((els, value) => els.every((el) => el.textContent.trim() === value), chosenType), 'Type filter should show only the selected type');
  await page.locator('.aim-reset').click();
  assert(await visibleCount() === baselineRows, 'Reset should restore all rows after region, year and type filters');

  await clickText('.aim-regions button', '中国');
  const chinaRows = await visibleCount();
  assert(chinaRows > 0 && await page.locator('.aim-event .aim-region-name').evaluateAll((els) => els.every((el) => el.textContent.trim() === '中国')), 'China filter should show China events only');
  const companySelect = page.locator('.aim-controls select').nth(0);
  await companySelect.selectOption({ label: '深度求索（DeepSeek）' });
  assert(await visibleCount() > 0, 'DeepSeek company filter should retain events');
  const deepseekRow = page.locator('#aim-deepseek-r1-reasoning-weights');
  await deepseekRow.waitFor();
  assert((await deepseekRow.locator('.aim-date button').innerText()).includes('2025.01.20'), 'DeepSeek-R1 row should show 2025-01-20');
  await deepseekRow.locator('.aim-date button').click();
  await page.waitForFunction(() => location.hash === '#deepseek-r1-reasoning-weights');
  await page.locator('.aim-chart-tooltip').filter({ hasText: 'DeepSeek-R1' }).waitFor();
  assert((await page.locator('.aim-chart-tooltip').innerText()).includes('2025-01-20'), 'Table-to-chart focus should show the DeepSeek-R1 date and tooltip');

  await page.locator('.aim-reset').click();
  const resetRows = await visibleCount();
  assert(resetRows === baselineRows, 'Timeline reset should restore the baseline row count');
  const firstMarker = page.locator('.aim-event-marker').first();
  const markerName = await firstMarker.getAttribute('aria-label');
  const markerDate = markerName?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  assert(markerDate, 'Chart event marker should expose its event date');
  await firstMarker.locator('.aim-hit').click();
  const focusedRowId = new URL(page.url()).hash.slice(1);
  assert(focusedRowId.length > 0, 'Chart-to-table focus should set an event hash');
  await page.locator(`#aim-${focusedRowId}.is-focused`).waitFor();
  assert((await page.locator(`#aim-${focusedRowId} .aim-date button`).innerText()).replaceAll('.', '-') === markerDate, 'Chart marker should focus the matching dated table row');
  await page.reload();
  await page.locator(`#aim-${focusedRowId}.is-focused`).waitFor();
  await clickText('.aim-regions button', '美国');
  assert(new URL(page.url()).hash === '', 'Changing timeline filters should clear the focused event hash');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFromHome(origin);
  const dimensions = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert(dimensions.scrollWidth <= dimensions.width, `390px viewport has horizontal overflow: ${JSON.stringify(dimensions)}`);
  const mobileBase = await range();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await dragTouch(cdp, page.locator('[data-testid="brush-start"]'), 24);
  const mobileStart = await range();
  assertBounds(mobileStart);
  assert(mobileStart.start > mobileBase.start && mobileStart.end === mobileBase.end, 'Touching the start handle should move only the start date');
  await dragTouch(cdp, page.locator('[data-testid="brush-end"]'), -24);
  const mobileEnd = await range();
  assertBounds(mobileEnd);
  assert(mobileEnd.end < mobileStart.end && mobileEnd.start === mobileStart.start, 'Touching the end handle should move only the end date');
  await dragTouch(cdp, page.locator('[data-testid="brush-pan"]'), 24);
  const mobilePan = await range();
  assertBounds(mobilePan);
  assert(mobilePan.start !== mobileEnd.start && mobilePan.end !== mobileEnd.end, 'Touching the selection should pan the date window');
  const mobileRows = await visibleCount();
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false });
  await cdp.detach();

  return {
    origin,
    desktop: { baselineRows, filters: { us: usRows, year2025: yearRows, type: typeRows }, brush: { start: afterStart, end: afterEnd, pan: afterPan, keyboard: afterKeyboard }, issuers: 2, selectedMarketSymbols: 2, marketCandles, marketBaseChanged: true, deepseekTableChart: '2025-01-20', chartTableFocus: focusedRowId, hashReload: true },
    mobile: { ...dimensions, reducedMotion: 'reduce', touchBrush: { start: mobileStart, end: mobileEnd, pan: mobilePan }, rows: mobileRows },
  };
}
