async (page) => {
  const root = new URL(page.url()).origin
  const results = []
  const errors = []
  page.on('pageerror', (err) => errors.push(String(err)))
  for (const width of [1366, 375]) {
    await page.setViewportSize({ width, height: 960 })
    await page.goto(root)
    await page.locator('nav a[href="/reports/2026-12-ai-tracker"]').click()
    await page.locator('.track-plot circle').first().waitFor()
    const buttons = page.locator('.tracker aside button')
    if ((await buttons.count()) !== 9) throw Error('navigation')
    await page.locator('.track-plot circle').first().hover({ force: true })
    await page.locator('.track-tip').waitFor({ timeout: 3000 })
    await page.locator('.track-keys button').first().click()
    await page.getByRole('button', { name: '按模型族' }).click()
    await page.getByRole('checkbox', { name: /前沿纪录/ }).click()
    if (await page.locator('.track-plot [data-series="frontier"]').count()) throw Error('record toggle')
    for (const button of await buttons.all()) {
      await button.click()
      await page.locator('.track-controls').waitFor({ timeout: 3000 })
      const result = await page.evaluate(() => ({
        title: document.querySelector('.track-panel h2').textContent,
        points: document.querySelectorAll('.track-plot circle').length,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }))
      results.push([width, result.title, result.points, result.overflow])
      if (result.overflow > 1) throw Error(JSON.stringify(result))
      const selector = page.locator('.track-controls select').first()
      const options = await selector.evaluate((el) => Array.from(el.options, (o) => o.value))
      for (const value of options) {
        await selector.selectOption(value)
        if (!(await page.locator('.tracker article a').getAttribute('href')).startsWith('https://'))
          throw Error(value)
      }
    }
  }
  if (errors.length) throw Error(errors.join())
  return results
}
