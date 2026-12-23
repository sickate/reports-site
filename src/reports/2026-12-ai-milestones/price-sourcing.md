# AI milestones price data

The market overlay plots the normalized daily series in `historical-returns.json`
(first close = 100, split-adjusted, no dividend reinvestment), from 2022-11-30 to
2026-12-18. `prices.json` holds each symbol's identity, unit, adjustment
convention and a public reference page; its `data` arrays are empty because the
plotted values come from `historical-returns.json`.

## Symbols and reference pages

| Symbol | Public reference | Identity / caveat |
| --- | --- | --- |
| SOX | <https://indexes.nasdaq.com/Index/Overview/sox> | PHLX Semiconductor Sector Index, price return (not SOXX ETF). |
| SMH | <https://www.nasdaq.com/market-activity/etf/smh/historical> | VanEck Semiconductor ETF. |
| MU | <https://www.nasdaq.com/market-activity/stocks/mu/historical> | Micron Technology. |
| NVDA | <https://www.nasdaq.com/market-activity/stocks/nvda/historical> | NVIDIA. |
| SNDK | <https://www.nasdaq.com/market-activity/stocks/sndk/historical> | Sandisk Corporation. SEC filings confirm regular-way trading began 2025-02-24 after separation from Western Digital. Do not backfill earlier dates with WDC or old SanDisk prices. |
| ASML | <https://www.nasdaq.com/market-activity/stocks/asml/historical> | U.S.-listed ASML ADR, USD quotation. |
| LITE | <https://www.nasdaq.com/market-activity/stocks/lite/historical> | Lumentum Holdings. |
| BUG | <https://www.globalxetfs.com/funds/bug> | Global X Cybersecurity ETF. |
| IGV | <https://www.ishares.com/us/products/239771/ishares-expanded-tech-software-sector-etf> | iShares Expanded Tech-Software Sector ETF. |

## Import a local CSV

The updater reads a local CSV only and never fetches data. It validates sorted
unique ISO dates and positive closes, enforces the exact first and declared
latest row, and never fills missing dates.

```sh
node src/reports/2026-12-ai-milestones/update-ai-prices.mjs \
  --symbol NVDA \
  --csv /path/to/close-export.csv \
  --latest 2026-12-18 \
  --source https://provider.example/download/reference \
  --license https://provider.example/terms \
  --adjustment "拆股调整后的收盘价；现金分红不再投资调整" \
  --rights-confirmed
```

CSV schema is a header followed by one row per actual trading date:

```csv
date,close
2022-11-30,160.25
2022-12-01,171.35
```

For SNDK the required first date is 2025-02-24. The comparison uses
split-adjusted closes and excludes cash-dividend reinvestment for equities and
ETFs; SOX is a price-return index. Do not mix in adjusted closes that include
dividends without labeling and applying them consistently.

## References

- SEC filing: SNDK began regular-way trading on 2025-02-24:
  <https://www.sec.gov/Archives/edgar/data/106040/000119312525033383/d847507d8k.htm>
