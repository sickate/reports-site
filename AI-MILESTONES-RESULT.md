# AI Milestones — QA result

Date: 2026-12-20 (Asia/Shanghai)
Target: production build preview at `http://127.0.0.1:4197/`
Status: browser QA passed

## Browser evidence

Executed against the production preview with Playwright (`mcp__playwright__browser_run_code_unsafe`), covering the same flow as `scripts/test-ai-milestones-playwright.js`.

- Homepage navigation opened `/reports/2026-12-ai-milestones`; the timeline rendered 47 event cards (25 US, 22 CN); the year bar and source/evidence UI were present.
- Desktop viewport: 1440 × 1000; document scroll width was 1440 px (no horizontal overflow). No browser runtime errors.
- Narrow viewport: 390 × 844 with `prefers-reduced-motion: reduce`; document scroll width was 390 px and reduced motion was active. No browser runtime errors.
- Market selection started empty. Selecting SNDK and NVDA showed two selected symbols. With two selected, five other symbols were disabled; removing a selected symbol reduced the selection to one. Reset cleared selection.
- In-memory synthetic CSVs loaded two rows each for SNDK and NVDA. Their comparison chart rendered two plotted market paths and the note confirmed the common first date, `2025-02-24`, was normalized to 100. Empty packaged data showed its no-data message before import.
- Malformed CSV returned the accessible inline error `表头必须包含 date,close。`; it did not create an import source row or cause a runtime error.
- Region, year, company, and type filters changed the timeline. 2025 + US showed 6; adding OpenAI showed 2, and adding multimodal showed 1. The incompatible DeepSeek combination yielded 0. Reset returned to `47 / 47 条`, `全部地区`, `全部`, and `ALL` for both selects.
- Opening the first event set `#openai-chatgpt-launch` and focused that card. Reload retained the hash and focus. Changing the region filter cleared the hash.

Luna authored `scripts/test-ai-milestones-playwright.js` and `scripts/test-ai-milestones-data.mjs`. Astra separately ran the Playwright browser test against the same preview and reported a pass with 47 events (25 US, 22 CN), two plotted market paths, base-100 comparison, hash reload/focus, and 390 px reduced-motion checks.

## Data sourcing limitation

The seven packaged market feeds have no confirmed redistribution rights, so the UI correctly starts without packaged price data and requires users to import their own CSV for charting. See [`price-sourcing.md`](src/reports/2026-12-ai-milestones/price-sourcing.md) for the feed/rightsholder notes and import conventions. Synthetic QA rows above were in-memory fixtures only.

## Build and release state

The parent agent reports `npm run build` passed with a chunk-size warning, and the data checks passed. This is local preview verification; no CI, push, or deployment was run as part of this QA.

## Work attribution

- Luna — `gpt-6-luna`, high reasoning: research of US/CN milestones and market prices; quote and evidence QA; timeline, market, and visual QA.
- Astra — design and review; independent Playwright browser verification noted above.
