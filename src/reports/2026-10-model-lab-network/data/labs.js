// Model-lab profiles: valuations, cap tables, funding rounds, governance notes.
// Cap-table rows: `pct` is the point value (drawn solid, or hatched if an estimate);
// `pctLow`/`pctHigh` give the range. A row with no point value but a range draws
// its low end and a dashed extension to the high end. `residual: true` rows are
// computed as 100% minus everything drawn (see lib/derive.js) and labelled derived.
// `notDrawn` rows are listed in the table but never drawn (unknown % or overlap).

export const SRC = {
  anthropic424b4: 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm',
  msft10q: 'https://www.sec.gov/Archives/edgar/data/0000789019/000119312526436133/msft-20260930.htm',
  oaiMar26: 'https://openai.com/index/accelerating-the-next-phase-ai/',
  oaiStructure: 'https://openai.com/our-structure/',
  bbgOai852: 'https://www.bloomberg.com/news/articles/2026-03-31/openai-valued-at-852-billion-after-completing-122-billion-round',
  softbankIr: 'https://japanir.jp/en/company/company-9984/ir/9984-20261001-01_wp_share_buyback/',
  cnbcAntIpo: 'https://www.cnbc.com/2026/11/18/anthropic-ipo-ai-offering-price.html',
  antIpo: 'https://www.anthropic.com/news/anthropic-prices-initial-public-offering',
  cnbcMerger: 'https://www.cnbc.com/2026/02/03/musk-xai-spacex-biggest-merger-ever.html',
  wikiSpacexIpo: 'https://en.wikipedia.org/wiki/Initial_public_offering_of_SpaceX',
  nvda13f: 'https://fortune.com/2026/08/15/nvidia-21-billion-spacex-stake-30-billion-intel-shares/',
  nvda13fQ3: 'https://fourweekmba.com/ai-nvidias-13f-spacex-stake-up-6-3-to-130-5m-shares-in-q3/',
  mistralD: 'https://www.bloomberg.com/news/articles/2026-09-08/mistral-ai-raises-at-21-billion-valuation-in-samsung-led-round',
  mistralDEuronext: 'https://live.euronext.com/en/financial-news/french-ai-company-mistral-hits-24-billion-valuation-funding-round',
  mistralC: 'https://mistral.ai/news/mistral-ai-raises-1-7-b-to-accelerate-technological-progress-with-ai',
  mistralCAsml: 'https://www.freemalaysiatoday.com/category/business/2025/09/09/mistral-ai-raises-e1-7bil-as-asml-becomes-its-top-shareholder',
  bbgMistralFounders: 'https://www.bloomberg.com/news/articles/2025-09-11/first-ai-billionaires-emerge-from-french-homegrown-startup',
};

const ICARUS = 'Icarus research library';

export const LABS = [
  // ───────────────────────────────── OpenAI ─────────────────────────────────
  {
    id: 'openai',
    name: 'OpenAI',
    legalName: 'OpenAI Group PBC',
    status: 'Private',
    currency: 'USD',
    valuation: {
      valueB: 852, label: 'Post-money, $122B round', grade: 'official', date: '2026-03-31', sourceUrl: SRC.oaiMar26,
      basis: 'Latest priced round: $122B primary closed 2026-03-31 at $730B pre / $852B post.',
    },
    valuationAlt: {
      valueB: 1250, label: 'pre-money, Nov-2026 round in progress (not closed)', grade: 'reported', date: '2026-11-12',
      sourceUrl: 'https://www.benzinga.com/markets/private-markets/26/11/63213967/openai-raises-15b-at-1-25t-valuation-in-latest-funding-round-amid-ipo-plans',
      basis: 'Target cut to ~$20B at $1.25T pre-money (Bloomberg 2026-10-31 / 11-12); first close < $20B ($11–15B reported); final close not disclosed. Shown as in-progress, not as a priced valuation.',
    },
    capTableValuationB: 852,
    capTableValuationLabel: '$852B post (Mar-2026)',
    capTable: [
      { holder: 'Microsoft', entity: 'microsoft', pct: 24, grade: 'official', date: '2026-09-30', sourceUrl: SRC.msft10q,
        basis: 'As-converted equity-method stake per Microsoft 10-Q (quarter ended 2026-09-30). Was ~27% at the Oct-2025 recap, 32.5% of the old for-profit.' },
      { holder: 'OpenAI Foundation', entity: 'openai', pct: 23, pctLow: 22.5, pctHigh: 26, grade: 'estimate', date: '2025-10-28', sourceUrl: SRC.oaiStructure,
        basis: '26% is the only official figure (Oct-2025 recap). ~23% scales it by Microsoft’s 27%→24% dilution. Foundation also holds a warrant for more equity if value rises >10× within 15 years.' },
      { holder: 'SoftBank (Vision Fund 2)', entity: 'softbank', pct: 13, pctLow: 13, pctHigh: 13.9, grade: 'official', date: '2026-10-01', sourceUrl: SRC.softbankIr,
        basis: '~13% per SoftBank after the final $10B tranche (cumulative $64.6B). 13.9% per SoftBank’s TSE filing as reported by Bloomberg / The Information (2026-10-03).' },
      { holder: 'NVIDIA', entity: 'nvidia', pct: 3.5, pctLow: 3, pctHigh: 4, grade: 'estimate', date: '2026-03-31', sourceUrl: SRC.bbgOai852,
        basis: '$30B in the Mar-2026 round ÷ $852B post-money. Ignores the small 2024 stake and later dilution.' },
      { holder: 'Amazon', entity: 'amazon', pct: 5, grade: 'reported', date: '2026-08-01', sourceLabel: 'Icarus research library — The Information summary (2026-08-01)',
        basis: '~5% after the $50B commitment was fully funded by Jul-2026 (The Information). OpenAI has not disclosed it; our own bounds were 1.8% ($15B upfront ÷ $852B) to 5.9% ($50B ÷ $852B).' },
      { holder: 'Other / undisclosed', residual: true, grade: 'derived', date: '2026-12-08',
        basis: 'Residual: employees, Thrive, Khosla, Altimeter, Dragoneer, MGX, T. Rowe, retail via banks, others. Individual stakes undisclosed.' },
    ],
    capTableNote: 'Only Microsoft (10-Q) and SoftBank (company IR) disclose a current %. The Oct-2025 recap split was Foundation 26% / Microsoft ~27% / others ~47% (fully diluted). The Nov-2026 round, if it closes as reported, dilutes everyone by roughly 1–2%.',
    governance: [
      'OpenAI Group PBC is controlled by the non-profit OpenAI Foundation, which appoints the PBC board.',
      'Microsoft keeps model/IP rights through 2032 but lost its right of first refusal on OpenAI compute (Oct-2025 recap).',
      'OpenAI has ruled out a 2026 IPO; a confidential draft S-1 was reportedly filed mid-2026 (unverified).',
      'TSMC’s board approved up to $500M of OpenAI Group PBC preferred stock (board resolution 2026-11-10; official, via Icarus research library).',
    ],
    rounds: [
      { date: '2019-07-22', short: 'MSFT ’19', name: 'Microsoft strategic investment', amount: 1, kind: 'primary', grade: 'official', sourceUrl: 'https://openai.com/index/microsoft-invests-in-and-partners-with-openai/' },
      { date: '2023-01-23', short: 'MSFT ’23', name: 'Microsoft multiyear investment', amount: 10, kind: 'primary', grade: 'reported', sourceUrl: 'https://blogs.microsoft.com/blog/2023/01/23/microsoftandopenaiextendpartnership/', note: '~$10B reported; Microsoft total ~$13B.' },
      { date: '2024-10-02', short: 'Oct ’24', name: 'Primary round (Thrive lead)', amount: 6.6, post: 157, kind: 'primary', grade: 'official', sourceUrl: 'https://openai.com/index/scale-the-benefits-of-ai/' },
      { date: '2025-03-31', short: 'Mar ’25', name: 'Primary round (SoftBank lead)', amount: 40, post: 300, kind: 'primary', grade: 'official', sourceUrl: 'https://openai.com/index/march-funding-updates/', note: 'Paid in tranches through Dec-2025; SoftBank $30B of $40B.' },
      { date: '2025-10-02', short: 'Oct ’25 sec.', name: 'Employee secondary sale', amount: 6.6, post: 500, kind: 'secondary', grade: 'reported', sourceUrl: 'https://www.cnbc.com/2025/10/02/openai-share-sale-500-billion-valuation.html' },
      { date: '2025-10-28', short: 'Recap', name: 'Recapitalisation into OpenAI Group PBC', amount: null, post: 500, kind: 'restructuring', grade: 'official', sourceUrl: SRC.oaiStructure },
      { date: '2026-03-31', short: 'Mar ’26', name: 'Primary round ($122B)', amount: 122, pre: 730, post: 852, kind: 'primary', grade: 'official', sourceUrl: SRC.oaiMar26, note: 'Amazon $50B ($35B contingent), NVIDIA $30B, SoftBank $30B (3 tranches); investor split per Bloomberg (reported).' },
      { date: '2026-08-15', short: 'Aug ’26 tender', name: 'Employee tender', amount: 7, post: 852, kind: 'secondary', grade: 'estimate', sourceUrl: 'https://www.useluminix.com/reports/company-overviews/openai-valuation-and-ipo-timing', note: 'Aggregator-only sourcing; unverified. Month only (Aug-2026).' },
      { date: '2026-11-12', short: 'Nov ’26 (open)', name: 'Primary round — in progress', amount: null, pre: 1250, kind: 'in-progress', grade: 'reported', sourceUrl: 'https://americanbazaaronline.com/2026/11/07/openai-raises-11-billion-at-1-25-trillion-valuation-491769/', note: 'Target ~$20B at $1.25T pre-money; first close < $20B ($11B Bloomberg/Reuters, $15B CNBC); final close not disclosed. Not plotted as a priced valuation.' },
    ],
  },

  // ──────────────────────────────── Anthropic ───────────────────────────────
  {
    id: 'anthropic',
    name: 'Anthropic',
    legalName: 'Anthropic, PBC · Nasdaq: ANT',
    status: 'Public since 2026-11-18 IPO ($83)',
    currency: 'USD',
    valuation: {
      valueB: 1097, label: 'Basic market cap at $83 IPO price', grade: 'official', date: '2026-11-18', sourceUrl: SRC.anthropic424b4,
      basis: '$83 × 13,219,642,276 shares outstanding post-IPO + placement (424B4). Excludes Amazon note shares and options.',
    },
    valuationAlt: {
      valueB: 1500, label: 'fully diluted at $83 (CNBC)', grade: 'reported', date: '2026-11-18', sourceUrl: SRC.cnbcAntIpo,
      basis: 'Fully diluted value at the IPO price per CNBC.',
    },
    capTableValuationB: 1097,
    capTableValuationLabel: '$1.10T basic at $83',
    capTable: [
      { holder: 'Amazon', entity: 'amazon', pct: 14.65, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4,
        basis: '1,936,452,353 Class N (non-voting) ÷ 13,219,642,276 shares. Remaining convertible notes are subject to a 12% ownership cap; uncapped ≈23.6%. Pre-IPO 16.2%.' },
      { holder: 'Google (Alphabet)', entity: 'google', pct: 13.43, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4,
        basis: '1,774,959,745 Class N (non-voting) incl. $10B bought in the concurrent placement. Capped at 14.99% fully diluted.' },
      { holder: 'Seven co-founders', entity: 'anthropic', pct: 12.66, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4,
        basis: '1,673,460,594 Class A incl. options/RSUs vesting within 60 days; ~1.8% each (Dario & Daniela Amodei, Brown, Clark, Kaplan, McCandlish, Olah).' },
      { holder: 'IPO public investors', pct: 7.41, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4, tone: 1,
        basis: '980,000,000 Class A at $83 (956.4M primary + 23.6M founder secondary), before the 147M-share greenshoe.' },
      { holder: 'Public Benefit Fund', pct: 6.41, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4, tone: 2,
        basis: '846,840,960 shares (Initial Public Benefit Issuance) held by a wholly owned subsidiary; legally outstanding.' },
      { holder: 'Placement ex-Google', pct: 1.46, grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4, tone: 0,
        basis: '192,771,080 Class N = $16B of the $26B placement at $83: NVIDIA $10B, AMD $2.5B, Microsoft $1B, Broadcom $1B, Micron $1B, TSMC $0.5B.' },
      { holder: 'GIC, Sequoia (each)', pctLow: 0.5, pctHigh: 1.5, grade: 'estimate', date: '2026-11-01', sourceUrl: 'https://www.useluminix.com/reports/company-overviews/who-owns-anthropic', notDrawn: true,
        basis: '~1% each (Bloomberg-sourced, via aggregator). Inside the residual below; not drawn separately.' },
      { holder: 'Other / undisclosed', residual: true, grade: 'derived', date: '2026-12-08',
        basis: 'Residual: employees, Spark, Menlo, Lightspeed, ICONIQ, Fidelity, GIC, Coatue, Altimeter, Dragoneer, Greenoaks, Sequoia, MGX, Salesforce, ex-FTX stake buyers, etc. No VC holds >5% of voting Class A (424B4).' },
    ],
    capTableNote: 'From the 424B4 prospectus (filed 2026-11-19) — the highest-confidence cap table on this page. Class N (Amazon + Google + placement) = 42.6% of capital stock, all non-voting.',
    governance: [
      'Founders’ LLC holds one Class F share carrying a fixed 50.1% of general voting power.',
      'The Long-Term Benefit Trust (Class T) elects a majority of the board.',
      'Amazon and Google hold non-voting Class N stock; no board seats.',
      'Amazon’s remaining convertible notes convert only within a 12% ownership cap; Google is capped at 14.99% fully diluted.',
      'With the 147M-share greenshoe the IPO totals ~1.127B shares (~$93.5B) vs 980M / $81.3B base.',
    ],
    rounds: [
      { date: '2021-05-28', short: 'A', name: 'Series A', amount: 0.124, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-raises-124-million-to-build-more-reliable-general-ai-systems' },
      { date: '2022-04-29', short: 'B', name: 'Series B (FTX/Alameda lead)', amount: 0.58, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-raises-series-b-to-build-safe-reliable-ai' },
      { date: '2023-02-03', short: 'GOOG', name: 'Google investment', amount: 0.3, kind: 'primary', grade: 'reported', sourceUrl: 'https://www.ft.com/content/583ead66-467c-4bd5-84d0-ed5df7b5bf9c' },
      { date: '2023-05-23', short: 'C', name: 'Series C (Spark lead)', amount: 0.45, post: 4.1, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-series-c' },
      { date: '2023-09-25', short: 'AMZN 1', name: 'Amazon convertible notes, tranche 1', amount: 4, kind: 'convertible', grade: 'official', sourceUrl: 'https://www.aboutamazon.com/news/company-news/amazon-aws-anthropic-ai', note: '$1.25B Sep-2023 + $2.75B Mar-2024.' },
      { date: '2023-10-27', short: 'GOOG 2', name: 'Google commitment', amount: 2, kind: 'primary', grade: 'reported', sourceUrl: 'https://www.wsj.com/tech/ai/google-commits-2-billion-in-funding-to-ai-startup-anthropic-db4d4c50' },
      { date: '2024-05-01', short: 'D', name: 'Series D (Menlo lead)', amount: 1.2, post: 18.4, kind: 'primary', grade: 'official', sourceUrl: SRC.anthropic424b4, note: 'Jan–May 2024; month only.' },
      { date: '2024-11-22', short: 'AMZN 2', name: 'Amazon convertible notes, tranche 2', amount: 4, kind: 'convertible', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-amazon-trainium' },
      { date: '2025-03-03', short: 'E', name: 'Series E (Lightspeed lead)', amount: 3.5, post: 61.5, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-raises-series-e-at-usd61-5b-post-money-valuation' },
      { date: '2025-09-02', short: 'F', name: 'Series F (ICONIQ lead)', amount: 13, post: 183, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-raises-series-f-at-usd183b-post-money-valuation' },
      { date: '2025-11-18', short: 'MSFT+NVDA', name: 'Microsoft (up to $5B) & NVIDIA (up to $10B) commitments', amount: 15, kind: 'commitment', grade: 'official', sourceUrl: 'https://blogs.microsoft.com/blog/2025/11/18/microsoft-nvidia-and-anthropic-announce-strategic-partnerships/', note: 'Commitments, not a priced round; later folded into Series G/H and the IPO placement — overlaps those rounds.' },
      { date: '2026-02-12', short: 'G', name: 'Series G (GIC, Coatue lead)', amount: 30, post: 380, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-raises-30-billion-series-g-funding-380-billion-post-money-valuation', note: 'G-1 cash $23.45B; rest previously committed strategic money. Series G-2: Google/Amazon note purchases at $259.14/share (S-1).' },
      { date: '2026-05-28', short: 'H', name: 'Series H', amount: 65, post: 965, kind: 'primary', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/series-h', note: 'Includes ~$15B of already-committed cloud-vendor money (incl. $5B Amazon). Micron, Samsung, SK hynix joined. H-1 cash $45.73B.' },
      { date: '2026-11-18', short: 'IPO', name: 'IPO (Nasdaq: ANT) + concurrent placement', amount: 107.3, publicB: 81.3, post: 1097, kind: 'ipo', grade: 'official', sourceUrl: SRC.antIpo, note: '980M sh × $83 = $81.3B (incl. $1.96B founder secondary) + $26B placement. With greenshoe: ~1.127B sh (~$93.5B) + placement.' },
    ],
  },

  // ─────────────────────────────── SpaceX · xAI ─────────────────────────────
  {
    id: 'spacex',
    name: 'SpaceX · xAI',
    legalName: 'xAI is a wholly owned SpaceX subsidiary (merger 2026-02-02) · Nasdaq: SPCX',
    status: 'SpaceX public since 2026-06-12 IPO ($135)',
    currency: 'USD',
    valuation: {
      valueB: 1770, label: 'SpaceX at $135 IPO price', grade: 'reported', date: '2026-06-12', sourceUrl: SRC.wikiSpacexIpo,
      basis: '~$1.77T at the $135 IPO price; raised ~$75B (555.6M Class A × $135, before greenshoe).',
    },
    valuationAlt: {
      valueB: 250, label: 'xAI value in SpaceX merger', grade: 'reported', date: '2026-02-02', sourceUrl: SRC.cnbcMerger,
      basis: 'Share exchange valued SpaceX $1T + xAI $250B (CNBC/Bloomberg; BBC cites $125B — minority view).',
    },
    capTableValuationB: 250,
    capTableValuationLabel: 'xAI $250B (merger value)',
    capTable: [
      { holder: 'SpaceX', entity: 'spacex', pct: 100, grade: 'reported', date: '2026-02-03', sourceUrl: SRC.cnbcMerger,
        basis: 'xAI is wholly owned after the share exchange (each xAI share → 0.1433 SpaceX share).' },
    ],
    parent: {
      name: 'SpaceX holders (parent layer)',
      valuationB: 1770,
      valuationLabel: '$1.77T at $135',
      capTable: [
        { holder: 'Elon Musk', entity: 'spacex', pct: 42.5, grade: 'official', date: '2026-05-01', sourceLabel: `${ICARUS} — FCC filing (as of 2026-05-01)`,
          basis: '42.5% of equity and 83.8% of votes per SpaceX FCC filing as of 2026-05-01. Later reports (2026-12-08): ~42% equity / ~85% votes.' },
        { holder: 'IPO public investors', pct: 4.24, grade: 'derived', date: '2026-06-12', sourceUrl: SRC.wikiSpacexIpo, tone: 1,
          basis: '~$75B raised ÷ ~$1.77T (555.6M Class A ÷ ~13.1B shares derived as $1.77T ÷ $135). Excludes the 83.3M greenshoe.' },
        { holder: 'NVIDIA', entity: 'nvidia', pct: 1.0, grade: 'derived', date: '2026-09-30', sourceUrl: SRC.nvda13fQ3,
          basis: '~130.5M SpaceX Class A per NVIDIA 13F at 2026-09-30 (official holding; ~$19.7B market value) ÷ ~13.1B derived shares ≈ 1.0%. Originated as xAI equity.' },
        { holder: 'Former xAI holders', pctLow: 18, pctHigh: 20, grade: 'derived', date: '2026-02-03', sourceUrl: SRC.cnbcMerger, notDrawn: true,
          basis: '≈20% of the combined company pre-IPO ($250B ÷ $1.25T), ~19% post-IPO. Overlaps Musk and NVIDIA rows, so not drawn.' },
        { holder: 'Other / undisclosed', residual: true, grade: 'derived', date: '2026-12-08',
          basis: 'Residual: Founders Fund, Google, Fidelity, Valor, Baillie Gifford, ex-xAI investors (Sequoia, a16z, Kingdom Holding, QIA, Vy …), employees. No Google % is shown (only an unsourced podcast remark exists).' },
      ],
    },
    capTableNote: 'xAI no longer has its own cap table. X Corp merged into xAI on 2025-03-28 (xAI $80B + X $33B), then xAI into SpaceX on 2026-02-02.',
    governance: [
      'Musk controls SpaceX through 10-vote Class B stock: 83.8% of votes (FCC filing, 2026-05-01); ~85% reported later.',
      'xAI operates as “SpaceX AI”; it sells GPU compute to Anthropic (up to $120.5B) and Google ($920M/month).',
      'SPCX traded from a ~$211 peak back below the $135 IPO price in late Nov-2026; valuation shown is at IPO price.',
    ],
    rounds: [
      { date: '2023-12-01', short: 'Initial', name: 'xAI initial equity raise', amount: 0.135, kind: 'primary', grade: 'official', sourceUrl: 'https://www.sec.gov/Archives/edgar/data/1991564/000199156423000001/xslFormDX01.xml', note: 'Form D: $135M of a $1B offering (month only).' },
      { date: '2024-05-26', short: 'xAI B', name: 'xAI Series B', amount: 6, post: 24, kind: 'primary', grade: 'official', sourceUrl: 'https://x.ai/news/series-b', note: 'Amount official; $24B post reported.' },
      { date: '2024-12-23', short: 'xAI C', name: 'xAI Series C', amount: 6, post: 50, kind: 'primary', grade: 'official', sourceUrl: 'https://x.ai/news/series-c', note: 'NVIDIA and AMD participated; ~$50B reported.' },
      { date: '2025-03-28', short: '+X Corp', name: 'All-stock merger with X Corp', amount: null, post: 113, kind: 'restructuring', grade: 'reported', sourceUrl: 'https://www.reuters.com/markets/deals/musks-xai-buys-social-media-platform-x-45-billion-2025-03-28/' },
      { date: '2025-07-01', short: 'Debt+eq', name: 'xAI debt + equity raise', amount: 10, equityAmount: 5, kind: 'debt+equity', grade: 'reported', sourceUrl: 'https://www.reuters.com/business/finance/musks-xai-raises-10-billion-debt-equity-morgan-stanley-says-2025-07-01/', note: '$5B secured debt + $5B strategic equity.' },
      { date: '2026-01-06', short: 'xAI E', name: 'xAI Series E', amount: 20, post: 230, kind: 'primary', grade: 'official', sourceUrl: 'https://x.ai/news/series-e', note: 'Amount official; ~$230B reported by CNBC.' },
      { date: '2026-02-02', short: '→SpaceX', name: 'Acquired by SpaceX (share exchange)', amount: null, post: 250, kind: 'restructuring', grade: 'reported', sourceUrl: SRC.cnbcMerger, note: 'xAI valued at $250B; SpaceX $1T.' },
      { date: '2026-06-12', short: 'SPCX IPO', name: 'SpaceX IPO (parent)', amount: 75, publicB: 75, post: 1770, kind: 'ipo', grade: 'reported', sourceUrl: SRC.wikiSpacexIpo, note: '555.6M sh × $135 ≈ $75B before the 83.3M greenshoe; post = whole SpaceX at IPO price.' },
    ],
  },

  // ───────────────────────────────── Mistral ────────────────────────────────
  {
    id: 'mistral',
    name: 'Mistral',
    legalName: 'Mistral AI SAS',
    status: 'Private',
    currency: 'EUR',
    valuation: {
      valueB: 21, valueUsdB: 24, label: 'Post-money, €3B Series D', grade: 'reported', date: '2026-09-08', sourceUrl: SRC.mistralD,
      basis: '“Just over €21B” (~$24B) post-money; Samsung-led €3B Series D.',
    },
    capTableValuationB: 21,
    capTableValuationLabel: '€21B post (Series D)',
    capTable: [
      { holder: 'Founders & employees (> 50%)', pct: 50, grade: 'reported', date: '2026-09-24', sourceUrl: 'https://www.lemonde.fr/en/economy/article/2026/09/24/arthur-mensch-ceo-of-french-start-up-mistral-ai-ai-is-software-it-can-be-controlled_6757890_19.html', tone: 1,
        basis: 'CEO Arthur Mensch (Le Monde, 2026-09-24): founders and employees together hold “more than half” of the capital after Series D. Drawn at the 50% floor; the three co-founders’ individual stakes are not disclosed (Bloomberg Sep-2025: ≥8% each).' },
      { holder: 'ASML', pct: 9.4, pctLow: 9.4, pctHigh: 11.1, grade: 'estimate', date: '2026-09-08', sourceUrl: 'https://ourbrand.asml.com/m/6ea363f69344ebd4/original/asml-2025-annual-report-based-on-ifrs.pdf#page=330', tone: 0,
        basis: '11.1% fully diluted at 2025 year-end (ASML IFRS annual report, official). ASML took part again in Series D for an undisclosed amount, so today’s stake lies between ~9.4% (no pro-rata) and 11.1% (full pro-rata).' },
      { holder: 'Samsung Electronics', pct: null, grade: 'reported', date: '2026-09-08', sourceUrl: SRC.mistralD, notDrawn: true,
        basis: 'Led the €3B Series D; amount and % undisclosed. Inside the residual.' },
      { holder: 'Other / undisclosed', residual: true, grade: 'derived', date: '2026-12-08',
        basis: 'Residual: a16z, Lightspeed, General Catalyst, Index, DST, NVIDIA, Bpifrance, Microsoft (2024 €15M convertible), Samsung, PSG, Scaleup Europe Fund, others. The CEO told the French National Assembly (2026-05-12) that VC firms held < 30% before Series D.' },
    ],
    capTableNote: 'No official cap table. Only two thresholds come from the CEO himself: founders + employees > 50% (Sep-2026) and VC firms < 30% (May-2026, pre-Series D). ASML’s 11.1% is from its own 2025 accounts.',
    governance: [
      'Founders and employees hold more than half of the capital (CEO, Sep-2026).',
      'ASML was the largest outside holder after Series C (~11%, official-sourced); Samsung led Series D.',
      'Microsoft did not participate in Series D (Reuters).',
    ],
    rounds: [
      { date: '2023-06-13', short: 'Seed', name: 'Seed (Lightspeed lead)', amount: 0.105, post: 0.24, kind: 'primary', grade: 'reported', sourceUrl: 'https://techcrunch.com/2023/06/13/frances-mistral-ai-blows-in-with-a-113m-seed-round-at-a-260m-valuation-to-take-on-openai/' },
      { date: '2023-12-11', short: 'A', name: 'Series A (a16z lead)', amount: 0.385, post: 1.8, kind: 'primary', grade: 'reported', sourceUrl: 'https://techcrunch.com/2023/12/11/mistral-ai-raises-415m/' },
      { date: '2024-02-26', short: 'MSFT', name: 'Microsoft convertible', amount: 0.015, kind: 'convertible', grade: 'reported', sourceUrl: 'https://www.ft.com/content/cd6eb51a-3276-450f-87fd-97e8410db9eb' },
      { date: '2024-06-11', short: 'B', name: 'Series B (General Catalyst lead)', amount: 0.6, post: 5.8, kind: 'primary', grade: 'reported', sourceUrl: 'https://techcrunch.com/2024/06/11/paris-based-ai-startup-mistral-ai-raises-640-million/', note: '€468M equity + €132M debt reported.' },
      { date: '2025-09-09', short: 'C', name: 'Series C (ASML €1.3B lead)', amount: 1.7, pre: 10, post: 11.7, kind: 'primary', grade: 'official', sourceUrl: SRC.mistralC },
      { date: '2026-09-08', short: 'D', name: 'Series D (Samsung lead)', amount: 3, post: 21, kind: 'primary', grade: 'reported', sourceUrl: SRC.mistralD, note: '“Just over €21B” (~$24B). Co-leads PSG Equity, Scaleup Europe Fund.' },
    ],
  },
];

// Compact cards for labs without a meaningful public cap table.
export const SMALL_LABS = [
  { id: 'deepmind', name: 'Google DeepMind', headline: '100% Alphabet', grade: 'official', date: '2014-01-26', sourceUrl: 'https://abc.xyz/investor/',
    lines: ['Wholly owned since the 2014 acquisition (~$500–650M).', 'Alphabet also owns 13.43% of Anthropic (424B4).'] },
  { id: 'meta-msl', name: 'Meta Superintelligence Labs', headline: 'In-house · Meta 49% of Scale AI ($14.3B)', grade: 'reported', date: '2025-06-13', sourceUrl: 'https://fortune.com/2025/06/13/meta-scale-ai-alexandr-wang-superintelligence-team/',
    lines: ['Lab sits inside Meta Platforms; no outside equity.', 'Non-voting 49% of Scale AI for ~$14.3B (Scale >$29B); Alexandr Wang joined Meta.'] },
  { id: 'ssi', name: 'Safe Superintelligence (SSI)', headline: '$32B post (Apr-2025)', grade: 'reported', date: '2025-04-12', sourceUrl: 'https://techcrunch.com/2025/04/12/openai-co-founder-ilya-sutskevers-safe-superintelligence-reportedly-valued-at-32b',
    lines: ['$1B (2024, $5B) then $2B Greenoaks-led round at $32B.', 'Investors: a16z, Sequoia, DST, Lightspeed, Alphabet, NVIDIA. NVIDIA strategic investment Jul-2026, amount undisclosed.', 'No % disclosed.'] },
  { id: 'tml', name: 'Thinking Machines Lab', headline: '$12B post seed · talks at ≥$40B pre', grade: 'reported', date: '2026-11-16', sourceUrl: 'https://builtin.com/articles/thinking-machines-lab-raises-2b-10b-valuation-20250623',
    lines: ['$2B seed (Jul-2025) led by a16z with NVIDIA, AMD, Cisco, Accel, ServiceNow, Jane Street.', 'In talks: $4–6B at ≥$40B pre-money (reports vary), NVIDIA ~half; not signed as of 2026-11-16 (reported).', 'Mira Murati holds super-voting shares (reported).'] },
  { id: 'reflection', name: 'Reflection AI', headline: '~$27.5B post (est.)', grade: 'estimate', date: '2026-04-01', sourceUrl: 'https://sacra.com/c/reflection-ai/',
    lines: ['$2B Series B at $8B led by NVIDIA (Oct-2025, reported).', '2026 Series C ~$2.5B at ~$25B pre — aggregator-only, low confidence.'] },
];
