async (page) => {
  const assert = (ok, label) => {
    if (!ok) throw Error(label)
  }
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const url = new URL('/reports/2026-12-ai-tracker', page.url()).href
  const days = () =>
    page
      .locator('.track-window-dates time')
      .evaluateAll((nodes) => nodes.map((el) => Date.parse(el.dateTime) / 86400000))
  const ctl = (key) => page.getByTestId('tracker-window-' + key)
  const trend = page.locator('[data-series="trend"]')
  const points = page.locator('[data-tracker-point]')
  const results = []
  const cdp = await page.context().newCDPSession(page)
  for (const width of [1366, 375]) {
    const touch = width === 375
    await page.setViewportSize({ width, height: 900 })
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: touch })
    await page.goto(url)
    await trend.first().waitFor({ timeout: 8000 })
    const all = await days()
    const original = await points.count()
    assert(original > 200, 'missing ECI measurements')
    for (const group of ['按厂商', '按模型族']) {
      await page.getByRole('button', { name: group, exact: true }).click()
      const valid = await page.evaluate(() => {
        const css = (el, key) => getComputedStyle(el)[key]
        const legend = new Map(
          Array.from(document.querySelectorAll('.track-keys button'), (el) => [
            el.textContent.replace('●', '').trim(),
            css(el.firstElementChild, 'color'),
          ]),
        )
        const curves = [...document.querySelectorAll('[data-series="trend"]')]
        const dots = [...document.querySelectorAll('[data-tracker-point]')]
        const line = document.querySelector('[data-series="frontier"]').getAttribute('d')
        return [
          curves.length,
          curves.every(
            (p) => p.getAttribute('d').includes('C') && css(p, 'stroke') === legend.get(p.dataset.group),
          ),
          dots.every((p) => css(p, 'fill') === legend.get(p.dataset.group)),
          line.includes('H') && line.includes('V') && !line.includes('C'),
        ]
      })
      assert(valid[0] > 2 && valid.slice(1).every(Boolean), group + JSON.stringify(valid))
    }
    await page.getByRole('checkbox', { name: '平滑趋势' }).uncheck()
    assert((await trend.count()) === 0 && (await points.count()) === original, 'toggle trends')
    await page.getByRole('checkbox', { name: '平滑趋势' }).check()
    for (const [preset, span] of [
      ['30d', 30],
      ['90d', 90],
      ['180d', 180],
      ['1y', 365],
      ['all', all[1] - all[0] + 1],
    ]) {
      await ctl('preset-' + preset).click()
      const [a, b] = await days()
      assert(span === b - a + 1 && b === all[1], preset)
      const ticks = await page.locator('[data-date-tick]').allTextContents()
      assert(Date.parse(ticks[0]) / 86400000 === a && Date.parse(ticks.at(-1)) / 86400000 === b, 'live ticks')
      if (preset === '30d') assert((await points.count()) < original, 'zoom points')
    }
    const drag = async (key, delta) => {
      await ctl('track').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      const { x, y, width: w, height: h } = await ctl(key).boundingBox()
      const px = x + (key === 'start' ? w - 6 : key === 'end' ? 6 : w / 2)
      const py = y + h / 2
      if (touch) {
        const send = (type, x) =>
          cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y: py }] })
        await send('touchStart', px)
        for (let i = 1; i <= 6; i++) await send('touchMove', px + (delta * i) / 6)
        await send('touchEnd', null)
      } else {
        await page.mouse.move(px, py)
        await page.mouse.down()
        await page.mouse.move(px + delta, py, { steps: 6 })
        await page.mouse.up()
      }
      return days()
    }
    const a = await drag('start', 52)
    const b = await drag('end', -52)
    const c = await drag('pan', 33)
    assert(
      a[0] > all[0] && b[1] < a[1] && c[0] > b[0] && c[1] - c[0] === b[1] - b[0],
      JSON.stringify({ width, all, a, b, c }),
    )
    await ctl('preset-30d').click()
    const narrow = await drag('pan', -42)
    assert(narrow[1] < all[1] && narrow[1] - narrow[0] === 29, 'narrow pan')
    await ctl('start').press('End')
    const single = await days()
    assert(
      single[0] === single[1] &&
        !(await page.locator('.track-plot').evaluate((el) => /NaN|Infinity/.test(el.innerHTML))),
      'single date',
    )
    await ctl('preset-all').click()
    await page.locator('.track-controls select').nth(1).selectOption('evaluated')
    assert(!(await ctl('track').count()) && !(await page.locator('[data-date-tick]').count()), 'no dates')
    await page.locator('.track-controls select').nth(1).selectOption('release')
    assert((await points.count()) === original, 'restore all')
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow')
    await page.getByRole('button', { name: 'FrontierMath Erdős' }).click()
    await page.locator('.track-controls select').nth(1).selectOption('release')
    const pair = await points.evaluateAll(nodes => {
      const byPosition = new Map()
      for (const [i, node] of nodes.entries()) {
        const key = node.getAttribute('cx') + ',' + node.getAttribute('cy')
        if (byPosition.has(key)) return [byPosition.get(key),i]
        byPosition.set(key,i)
      }
    })
    if (pair) {
      const marker = points.nth(pair[1])
      await marker.evaluate(el=>el.scrollIntoView({block:"center",behavior:"instant"}))
      await marker.click({ force: true })
      const before = await page.locator('.tracker article b').innerText()
      await marker.click({ force: true })
      const after = await page.locator('.tracker article b').innerText()
      assert(before !== after, 'cycle coincident measurements')
    }
    results.push({ width, touch, original, all, a, b, c, narrow, pair })
  }
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
  await cdp.detach()
  assert(!errors.length, errors.join())
  return results
}
