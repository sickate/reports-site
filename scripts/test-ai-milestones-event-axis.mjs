import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import puppeteer from "puppeteer";

const charts = new URL("../src/reports/2026-12-ai-milestones/", import.meta.url);
const archives = await Promise.all(
  ["us.json", "cn.json", "policy.json"].map(async (name) =>
    JSON.parse(await readFile(new URL(name, charts), "utf8")),
  ),
);
// Policy items (they carry `kind`) form their own lane and are not filtered by region.
// The axis covers the page's date window; policy items outside it appear only in the list.
const events = archives.flat().filter((event) => event.date >= "2022-11-30" && event.date <= "2026-12-20");
const target = events.find((event) => event.title === "DeepSeek-R1");
assert.ok(target, "DeepSeek-R1 detail fixture is required");

const address = process.env.REPORT_URL ??
  "http://127.0.0.1:4293/reports/2026-12-ai-milestones";
const options = { headless: true, args: ["--no-first-run", "--disable-background-networking"] };
if (process.env.PUPPETEER_EXECUTABLE_PATH) {
  options.executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
}
const browser = await puppeteer.launch(options);

const counts = () => ({
  width: document.documentElement.scrollWidth,
  markers: document.querySelectorAll(".aim-capability-marker").length,
  dots: [...document.querySelectorAll(".aim-capability-date-dot")].map((dot) => dot.dataset.eventId),
  arr: document.querySelectorAll(".aim-arr-mark").length,
  market: document.querySelectorAll(".aim-stock-candle").length,
});
const byText = async (page, selector, text) => {
  const elements = await page.$$(selector);
  for (const element of elements) {
    if (await element.evaluate((node, value) => (node.getAttribute("aria-label") ?? node.textContent).trim().includes(value), text)) return element;
  }
  throw new Error(`No "${text}" inside ${selector}`);
};
const activation = async (page, handle, mode) => {
  await handle.scrollIntoView();
  if (mode === "key") {
    await handle.focus();
    await page.keyboard.press("Enter");
  } else if (mode === "touch") {
    await handle.tap();
  } else {
    await handle.click();
  }
};

try {
  for (const mode of ["mouse", "touch", "key"]) {
    const page = await browser.newPage();
    try {
      const touch = mode === "touch";
      const width = touch ? 390 : 1440;
      await page.setViewport({ width, height: touch ? 844 : 1000, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
      await page.goto(address, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".aim-capability-marker");
      const initial = await page.evaluate(counts);
      assert.equal(initial.width, width, `${mode}: page width should not overflow`);
      assert.equal(initial.dots.length, events.length, `${mode}: every published event has a date marker`);
      assert.ok(initial.markers < initial.dots.length, `${mode}: dense events should cluster`);
      assert.ok(initial.arr > 0, `${mode}: ARR points still render`);
      const noMarkerOverlap = await page.evaluate(() =>
        [...document.querySelectorAll(".aim-capability-lane")].every((lane) => {
          const boxes = [...lane.querySelectorAll("button")].map((button) => button.getBoundingClientRect());
          return boxes.every((rect, index) => !index || boxes[index - 1].right <= rect.left);
        }),
      );
      assert.ok(noMarkerOverlap, `${mode}: event marker hit areas don't overlap`);

      const chartBounds = await page.evaluate(() => {
        const axis = document.querySelector(".aim-capability-axis");
        const plot = document.querySelector(".aim-chart-svg");
        const brush = document.querySelector('[data-testid="brush-start"]');
        return [plot.getBoundingClientRect().bottom, axis.getBoundingClientRect().top, axis.getBoundingClientRect().bottom, brush.getBoundingClientRect().top];
      });
      assert.ok(chartBounds[0] <= chartBounds[1] && chartBounds[2] <= chartBounds[3], `${mode}: event axis belongs between plot and brush`);

      for (const ticker of ["BUG", "IGV"]) {
        await activation(page, await byText(page, ".market-symbol", ticker), mode);
      }
      assert.ok((await page.evaluate(counts)).market > 100, `${mode}: historical performance still plots`);

      const deepseek = await byText(page, ".aim-capability-marker", target.title);
      await activation(page, deepseek, mode);
      await page.waitForSelector(".aim-capability-card");
      if ((await page.$eval(".aim-capability-card h4", (node) => node.textContent)) !== target.title) {
        const option = await byText(page, ".aim-capability-options button", target.title);
        await activation(page, option, mode);
      }
      const detail = await page.$eval(".aim-capability-card", (card) => ({
        title: card.querySelector("h4").textContent,
        date: card.querySelector("time").dateTime,
        change: card.textContent,
        href: card.querySelector("a").href,
      }));
      assert.equal(detail.title, target.title);
      assert.equal(detail.date, target.date);
      assert.ok(detail.change.includes(target.change));
      assert.equal(detail.href, target.source);
      assert.ok(page.url().endsWith(`#${target.id}`), "selection preserves event deep-link");
      const cardVisibleNearChart = await page.evaluate(() => {
        const chartAxis = document.querySelector(".aim-capability-axis").getBoundingClientRect();
        return chartAxis.bottom >= 0 && chartAxis.top <= innerHeight;
      });
      assert.ok(cardVisibleNearChart, "activation should not jump down to the table");

      await activation(page, await byText(page, ".aim-issuers button", "Anthropic"), mode);
      assert.deepEqual((await page.evaluate(counts)).dots, initial.dots, `${mode}: issuer should not filter complete event lane`);
      await activation(page, await byText(page, ".aim-yearbar button", "2025"), mode);
      const subset = (await page.evaluate(counts)).dots;
      assert.deepEqual(subset.sort(), events.filter((event) => event.date.startsWith("2025")).map((event) => event.id).sort());
      await activation(page, await byText(page, ".aim-regions button", "中国"), mode);
      assert.deepEqual((await page.evaluate(counts)).dots.sort(), events.filter((event) => event.date.startsWith("2025") && (event.region === "CN" || event.kind)).map((event) => event.id).sort());
      await page.focus('[data-testid="brush-end"]');
      await page.keyboard.down("Shift");
      for (let i = 0; i < 5; i += 1) await page.keyboard.press("ArrowLeft");
      await page.keyboard.up("Shift");
      const [from, to] = await page.$eval('[data-testid="window-range"]', (node) => node.textContent.trim().split(" — "));
      assert.equal(from, "2025-01-01");
      assert.ok(to < "2025-12-31", `${mode}: brush shortened the visible dates`);
      assert.deepEqual((await page.evaluate(counts)).dots.sort(), events.filter((event) => event.date >= from && event.date <= to && (event.region === "CN" || event.kind)).map((event) => event.id).sort());
      console.log(`${mode}/${width}px: ${initial.dots.length} dated events; event details, brush/filter sync, and market overlays passed`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
