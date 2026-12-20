async (page) => {
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const count = (selector) => page.locator(selector).count();
  const clickText = async (selector, text) => {
    await page.locator(selector).filter({ hasText: text }).first().click();
  };
  const visibleCount = async () => {
    const label = await page.locator('.aim-result-count').innerText();
    const match = label.match(/^(\d+) \/ (\d+) 条$/);
    assert(match, `Unexpected result count: ${label}`);
    const [visible, total] = match.slice(1).map(Number);
    const rows = await count('.aim-event');
    assert(visible === rows, `Displayed count ${visible} differs from ${rows} visible events`);
    const footer = await page.locator('.aim-footnote').innerText();
    const footerTotal = Number(footer.match(/共整理 (\d+) 条里程碑/)?.[1]);
    assert(total === footerTotal, `Result denominator ${total} differs from footer total ${footerTotal}`);
    return { visible, total };
  };
  const openFromHome = async (origin) => {
    await page.goto(`${origin}/`);
    await page.locator('a[href="/reports/2026-12-ai-milestones"]').click();
    await page.locator('.aim-report').waitFor();
  };

  const origin = new URL(page.url()).origin;
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await openFromHome(origin);

  const selected = '.market-symbol.is-selected';
  assert(await count(selected) === 0, 'Market should start with no selected symbols');
  await clickText('.market-symbol', 'SNDK');
  assert(await count(selected) === 1, 'Selecting SNDK should produce one selection');
  await clickText('.market-symbol', 'NVDA');
  assert(await count(selected) === 2, 'SNDK and NVDA should produce exactly two selections');
  assert(await count('.market-symbol:disabled') === (await count('.market-symbol') - 2), 'Every unselected symbol should be disabled at the two-symbol limit');

  const details = page.locator('details.market-import');
  await details.locator('summary').click();
  await details.locator('input[placeholder*="交易所历史数据"]').fill('Synthetic browser fixture');
  const importSelects = details.locator('select');
  await importSelects.nth(1).selectOption('split');
  const putCsv = async (fileName, content) => {
    await details.locator('input[type="file"]').evaluate((input, file) => {
      const transfer = new DataTransfer();
      transfer.items.add(new File([file.content], file.name, { type: 'text/csv' }));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, { name: fileName, content });
  };
  await putCsv('synthetic-sndk-fixture.csv', 'date,close\n2025-02-24,101.25\n2025-02-25,104.5\n');
  await page.getByRole('status').filter({ hasText: '已在本页载入 2 行' }).waitFor();
  await importSelects.nth(0).selectOption('NVDA');
  await putCsv('synthetic-nvda-fixture.csv', 'date,close\n2025-02-24,50\n2025-02-25,55\n');
  await page.waitForFunction(() => document.querySelectorAll('.market-source-row').length === 2
    && [...document.querySelectorAll('.market-source-row')].every((row) => row.textContent.includes('本页 CSV')));
  assert(await count('.market-symbol.is-selected') === 2, 'Both imported symbols should remain selected');
  assert(await count('.market-source-row') === 2, 'Both imported symbols should have source rows');
  assert(await count('.market-chart-wrap svg path.recharts-line-curve') === 2, 'Comparison chart should render exactly two line paths');
  const normalizedNote = await page.locator('.market-chart-note').filter({ hasText: '首个共同有值日期' }).innerText();
  assert(normalizedNote.includes('2025-02-24') && normalizedNote.includes('归一为 100'), 'Comparison should share 2025-02-24 as its base 100 date');

  await page.locator('.market-reset-selection').click();
  assert(await count(selected) === 0, 'Market reset should clear both selections');

  const all = await visibleCount();
  await clickText('.aim-regions button', '美国');
  const us = await visibleCount();
  assert(us.visible > 0 && us.visible < all.visible, 'US filter should narrow the timeline');
  assert(await page.locator('.aim-event .aim-region-name').evaluateAll((els) => els.every((el) => el.textContent.trim() === '美国')), 'US filter should show only US events');

  await page.locator('.aim-yearbar button').filter({ hasText: '2025' }).click();
  const year = await visibleCount();
  assert(await page.locator('.aim-event .aim-date a').evaluateAll((els) => els.every((el) => el.textContent.startsWith('2025.'))), 'Year filter should show only 2025 events');
  assert(year.visible <= us.visible, 'Year filter should not add timeline rows');

  const selects = page.locator('.aim-controls select');
  await selects.nth(0).selectOption({ label: 'OpenAI' });
  const company = await visibleCount();
  assert(company.visible > 0 && company.visible <= year.visible, 'OpenAI filter should keep matching 2025 US rows');
  const companyName = await selects.nth(0).locator('option:checked').innerText();
  assert(await page.locator('.aim-event-meta span:nth-child(2)').evaluateAll((els, value) => els.every((el) => el.textContent.trim() === value), companyName), 'Company filter should show only the selected company');
  await selects.nth(1).selectOption({ label: '多模态' });
  const kind = await visibleCount();
  assert(kind.visible > 0 && kind.visible <= company.visible, 'Multimodal filter should keep matching OpenAI rows');
  const typeName = await selects.nth(1).locator('option:checked').innerText();
  assert(await page.locator('.aim-tag').evaluateAll((els, value) => els.every((el) => el.textContent.trim() === value), typeName), 'Type filter should show only the selected type');

  await selects.nth(0).selectOption({ label: '深度求索（DeepSeek）' });
  const incompatible = await visibleCount();
  assert(incompatible.visible === 0, 'A China-only company combined with the US filter should produce zero rows');

  await page.locator('.aim-reset').click();
  const reset = await visibleCount();
  assert(reset.visible === all.visible && reset.total === all.total, 'Reset should restore the full event list');
  assert(await page.locator('.aim-regions button[aria-pressed="true"]').innerText() === '全部地区', 'Reset should restore all regions');
  assert(await page.locator('.aim-yearbar button[aria-pressed="true"]').innerText() === '全部', 'Reset should restore all years');
  assert(await selects.nth(0).inputValue() === 'ALL' && await selects.nth(1).inputValue() === 'ALL', 'Reset should restore company and type');

  const firstLink = page.locator('.aim-event h2 a').first();
  const eventId = (await firstLink.getAttribute('href')).slice(1);
  await firstLink.click();
  await page.waitForFunction((id) => location.hash === `#${id}`, eventId);
  await page.reload();
  await page.locator(`#aim-${eventId}.is-focused`).waitFor();
  await clickText('.aim-regions button', '中国');
  assert(new URL(page.url()).hash === '', 'Changing filters should clear the focused event hash');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openFromHome(origin);
  const dimensions = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert(dimensions.scrollWidth <= dimensions.width, `390px viewport has horizontal overflow: ${JSON.stringify(dimensions)}`);
  assert(await count(selected) === 0, 'Mobile report should also start with no selected symbols');
  await clickText('.market-symbol', 'SNDK');
  await clickText('.market-symbol', 'NVDA');
  assert(await count(selected) === 2, 'Mobile selection should permit exactly two symbols');
  await page.locator(selected).first().click();
  assert(await count(selected) === 1, 'Selected symbols should remain removable at the limit');

  return {
    origin,
    market: { defaultSelected: 0, selectedLimit: 2, imported: 2, plottedLines: 2, commonBaseDate: '2025-02-24' },
    timelineCounts: { all: all.visible, us: us.visible, year2025: year.visible, company: company.visible, type: kind.visible, reset: reset.visible },
    hashReload: eventId,
    mobile: { ...dimensions, reducedMotion: 'reduce' },
  };
}
