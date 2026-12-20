# AI milestones price data

As checked on 2026-12-20, this folder contains no close prices. An empty `data`
array is deliberate: I did not find a dataset with both the requested coverage
and terms explicitly permitting public redistribution of these prices.

## What was checked

- Nasdaq identifies SOX as the PHLX Semiconductor Sector Index and offers a
  historical date range/download in its Index Overview. Nasdaq's index data
  pages describe historical values as a licensed data product; use of Nasdaq
  index data for benchmarking requires an appropriate license.
- Nasdaq Basic advertises unlimited public display via its Digital Media
  License for Nasdaq Basic data. It is a paid/licensed channel for real-time
  equity data; it does not by itself establish rights to redistribute this
  requested multi-year historical close file. Nasdaq index licensing is a
  separate product path.
- Stooq's download terms are described as personal-use only, with
  redistribution requiring Stooq's consent. Alpha Vantage's API terms grant
  platform access but do not provide a blanket public redistribution license.
- Kaggle's CC0 “Huge Stock Market Dataset” states that it is the author's
  data, but its data was last updated in 2017 and cannot cover the requested
  2022-11-30–2026-12-20 interval. Other Kaggle/Hugging Face/GitHub copies either
  have unknown/vendor-restricted rights, older coverage, or trace to sources
  that do not authorize redistribution. A repository's code license does not
  establish rights to its market-data contents.

## Viewable reference pages

These pages can help readers inspect issuer/exchange quotes directly; they are
not evidence that the underlying series can be copied into this public site.

| Symbol | Public reference | Identity / caveat |
| --- | --- | --- |
| SOX | <https://indexes.nasdaq.com/Index/Overview/sox> | PHLX Semiconductor Sector Index, price return (not SOXX ETF). |
| SMH | <https://www.nasdaq.com/market-activity/etf/smh/historical> | VanEck Semiconductor ETF. |
| MU | <https://www.nasdaq.com/market-activity/stocks/mu/historical> | Micron Technology. |
| NVDA | <https://www.nasdaq.com/market-activity/stocks/nvda/historical> | NVIDIA. |
| SNDK | <https://www.nasdaq.com/market-activity/stocks/sndk/historical> | Sandisk Corporation. SEC filings confirm regular-way trading began 2025-02-24 after separation from Western Digital. Do not backfill earlier dates with WDC or old SanDisk prices. |
| ASML | <https://www.nasdaq.com/market-activity/stocks/asml/historical> | U.S.-listed ASML ADR, USD quotation. |
| LITE | <https://www.nasdaq.com/market-activity/stocks/lite/historical> | Lumentum Holdings. |

TradingView offers free branded, embeddable chart widgets; its Advanced Chart
widget supports adding comparison symbols. This may be a useful view-only
fallback for individual securities if the requested symbols are available in
its supported markets. The widget runs on TradingView's service, preserves its
branding/attribution, and does not provide an API or permission to extract its
price history into this report's JSON. The platform terms describe market data
as display-only and restrict copying/redistribution; so this is not a source
for the custom local comparison dataset. SOX coverage should be checked in the
symbol selector before relying on it.

## Import a licensed local export

The updater reads a local CSV only. Obtain data through a license that permits
public display and redistribution of the historical values, then pass the
direct data source URL and the terms/license URL. The script requires an
explicit `--rights-confirmed` acknowledgment, records the license URL in the
symbol's `adjustment` note, validates sorted unique ISO dates and positive
closes, enforces the exact first and declared latest row, and never fills
missing dates. The flag is an operator attestation, not legal verification.

```sh
node src/reports/2026-12-ai-milestones/update-ai-prices.mjs \
  --symbol NVDA \
  --csv /path/to/authorized-close-export.csv \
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

For SNDK the required first date is 2025-02-24. The comparison should use
split-adjusted closes and exclude cash-dividend reinvestment for equities and
SMH; SOX is a price-return index. Confirm the provider's exact adjustment
convention before import. Do not use adjusted close that includes dividends
without labeling and applying it consistently.

## Research references

- Nasdaq SOX overview and historical date-range interface:
  <https://indexes.nasdaq.com/Index/Overview/sox>
- Nasdaq index data and licensing note:
  <https://www.nasdaq.com/products/global-indexes/data>
- Nasdaq Basic Digital Media License and product coverage:
  <https://www.nasdaq.com/products/data/equities/nasdaq-basic>
- SEC filing: SNDK began regular-way trading on 2025-02-24:
  <https://www.sec.gov/Archives/edgar/data/106040/000119312525033383/d847507d8k.htm>
- Kaggle CC0 stock/ETF archive, last updated 2017-11-10:
  <https://www.kaggle.com/datasets/borismarjanovic/price-volume-data-for-all-us-stocks-etfs>
- Hugging Face US stock data is vendor-terms gated and states “Do not redistribute”:
  <https://huggingface.co/datasets/Hardy0102/quant-research-dataset>
- Alpha Vantage terms:
  <https://www.alphavantage.co/terms_of_service/>
- TradingView official widgets and platform terms:
  <https://www.tradingview.com/widget/> and <https://www.tradingview.com/policies/>
