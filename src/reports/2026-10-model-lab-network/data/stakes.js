// Equity stakes and investment commitments: investor → investee.
//
// One row per tranche / instrument. Amount fields (all USD billions):
//   amountB + amountKind:
//     'invested'    – closed cash at cost
//     'conditional' – up-to / milestone / commitment amount, not (yet) funded
//     'marketValue' – quarter-end market value (13F) or fair value, NOT cost
//   pct / pctLow / pctHigh – ownership (pctGrade overrides grade for the % only)
// direction: relative to the investor ('upstream' = supplier side, 'downstream' = customer side)
// Rows with neither amount nor pct ("held") record a disclosed position of unknown size.

import { SRC } from './labs.js';

const NVDA_Q3_HOLDINGS_NOTE = 'Named among NVIDIA private holdings in press coverage of NVIDIA’s Q3 FY27 filing (2026-11-17): private stakes total $65.5B; amount for this company undisclosed. Link not re-verified.';

export const STAKES = [
  // ── Microsoft ──
  { id: 'msft-openai', investor: 'microsoft', investee: 'openai', direction: 'downstream', instrument: 'equity', date: '2026-09-30',
    amountB: 13.8, amountKind: 'invested', amountGrade: 'reported', pct: 24, grade: 'official', sourceUrl: SRC.msft10q,
    basis: 'Cumulative cost ~$13.8B (press; Microsoft says “>$13B”). 24% as-converted per Microsoft 10-Q at 2026-09-30.' },
  { id: 'msft-anthropic-placement', investor: 'microsoft', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 1, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'IPO concurrent placement: 12,048,192 Class N at $83 (non-voting).' },
  { id: 'msft-anthropic-commit', investor: 'microsoft', investee: 'anthropic', direction: 'downstream', instrument: 'commitment', date: '2025-11-18',
    amountB: 5, amountKind: 'conditional', grade: 'official', sourceUrl: 'https://blogs.microsoft.com/blog/2025/11/18/microsoft-nvidia-and-anthropic-announce-strategic-partnerships/',
    basis: '“Up to $5B” (Nov-2025). Funded portion not broken out in the 424B4; may overlap the $1B placement.' },
  { id: 'msft-g42', investor: 'microsoft', investee: 'g42', direction: 'downstream', instrument: 'equity', date: '2024-04-16',
    amountB: 1.5, amountKind: 'invested', grade: 'reported', sourceUrl: null,
    basis: '$1.5B minority investment announced Apr-2024. Source link not re-verified this session.' },

  // ── Amazon ──
  { id: 'amzn-anthropic', investor: 'amazon', investee: 'anthropic', direction: 'downstream', instrument: 'convertible', date: '2026-11-19',
    amountB: 13, amountKind: 'invested', pct: 14.65, grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: '$8B 2023–24 convertible notes + $5B Series G-2 note purchase at $259.14/sh. 1,936,452,353 Class N = 14.65%; $6.2B rollover notes subject to a 12% cap.' },
  { id: 'amzn-anthropic-cond', investor: 'amazon', investee: 'anthropic', direction: 'downstream', instrument: 'convertible', date: '2026-04-20',
    amountB: 15, amountKind: 'conditional', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: '2026 NPA: $15B more in $5B increments on compute-capacity milestones, settled in Class N at 30-day VWAP, subject to cap.' },
  { id: 'amzn-openai', investor: 'amazon', investee: 'openai', direction: 'downstream', instrument: 'equity', date: '2026-07-31',
    amountB: 50, amountKind: 'invested', pct: 5, grade: 'reported', sourceUrl: 'https://www.citybiz.co/article/882621/amazon-completes-50b-openai-investment-finalizing-35b-funding-tranche/',
    basis: 'Part of the $122B round at $852B post: $15B upfront + $35B contingent tranche, fully funded by Jul-2026; ~5% stake (The Information summary, 2026-08-01, via Icarus research library). Our own bounds: 1.8–5.9%.' },

  // ── Google ──
  { id: 'goog-anthropic-early', investor: 'google', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 3, amountKind: 'invested', amountGrade: 'reported', pct: 13.43, grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: '~$3B+ invested 2023–25 (press, court documents). 1,774,959,745 Class N = 13.43% post-IPO (424B4); 14.99% cap.' },
  { id: 'goog-anthropic-g2', investor: 'google', investee: 'anthropic', direction: 'downstream', instrument: 'convertible', date: '2026-03-15',
    amountB: 10, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: '2026 NPA: 38.6M Series G-2 at $259.14 (~$10.0B). Month only (Mar-2026).' },
  { id: 'goog-anthropic-placement', investor: 'google', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 10, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'IPO concurrent placement: 120,481,927 Class N at $83.' },
  { id: 'goog-anthropic-npa', investor: 'google', investee: 'anthropic', direction: 'downstream', instrument: 'commitment', date: '2026-11-19',
    amountB: 10, amountKind: 'conditional', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'Remaining 2026 NPA capacity; draws through 2030 tied to compute agreements and revenue targets; 14.99% cap.' },
  { id: 'goog-terawulf', investor: 'google', investee: 'terawulf', direction: 'upstream', instrument: 'warrant', date: '2025-10-15',
    pct: 14, grade: 'reported', sourceUrl: 'https://cointelegraph.com/news/google-largest-shareholder-terawulf-ai-data-center-fluidstack',
    basis: 'Warrants (~73M sh) for backstopping ~$3.2B of Fluidstack lease obligations at Lake Mariner. Month only.' },
  { id: 'goog-cipher', investor: 'google', investee: 'cipher', direction: 'upstream', instrument: 'warrant', date: '2025-09-25',
    pct: 5.4, grade: 'reported', sourceUrl: 'https://fortune.com/crypto/2025/09/25/google-fluidstack-cipher-mining-bitcoin-miner-ai-data-centers/',
    basis: 'Warrants (~24M sh) for backstopping $1.4B of Fluidstack lease obligations at Barber Lake, TX; 5.4% pro forma.' },
  { id: 'goog-ssi', investor: 'google', investee: 'ssi', direction: 'downstream', instrument: 'equity', date: '2025-04-12',
    grade: 'reported', sourceUrl: 'https://techcrunch.com/2025/04/12/openai-co-founder-ilya-sutskevers-safe-superintelligence-reportedly-valued-at-32b',
    basis: 'Alphabet participated in the 2025 round at $32B; amount and % undisclosed.' },

  // ── NVIDIA ──
  { id: 'nvda-openai', investor: 'nvidia', investee: 'openai', direction: 'downstream', instrument: 'equity', date: '2026-03-31',
    amountB: 30, amountKind: 'invested', pct: 3.5, pctLow: 3, pctHigh: 4, pctGrade: 'estimate', grade: 'official', sourceUrl: 'https://openai.com/index/scaling-ai-for-everyone/',
    basis: '$30B equity in the $122B round (replaced the Sep-2025 $100B/10GW LOI). ~3.5% = $30B ÷ $852B (estimate).' },
  { id: 'nvda-anthropic-placement', investor: 'nvidia', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 10, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'IPO concurrent placement: 120,481,927 Class N at $83.' },
  { id: 'nvda-anthropic-commit', investor: 'nvidia', investee: 'anthropic', direction: 'downstream', instrument: 'commitment', date: '2025-11-18',
    amountB: 10, amountKind: 'conditional', grade: 'official', sourceUrl: 'https://blogs.nvidia.com/blog/microsoft-nvidia-anthropic-announce-partnership/',
    basis: '“Up to $10B” (Nov-2025). Funded portion not broken out; may overlap the placement.' },
  { id: 'nvda-spacex', investor: 'nvidia', investee: 'spacex', direction: 'downstream', instrument: 'equity', date: '2026-09-30',
    amountB: 19.7, amountKind: 'marketValue', pct: 1.0, pctGrade: 'derived', grade: 'official', sourceUrl: SRC.nvda13fQ3,
    basis: '~130.5M SpaceX Class A per NVIDIA 13F at 2026-09-30 (~$19.7B market value, not cost); originated as xAI equity. ~1.0% = 130.5M ÷ ~13.1B derived shares.' },
  { id: 'nvda-coreweave', investor: 'nvidia', investee: 'coreweave', direction: 'downstream', instrument: 'equity', date: '2026-01-26',
    amountB: 2, amountKind: 'invested', pct: 10, pctGrade: 'reported', grade: 'official', sourceUrl: 'https://nvidianews.nvidia.com/news/nvidia-and-coreweave-strengthen-collaboration-to-accelerate-buildout-of-ai-factories',
    basis: '$2B of Class A at $87.20 (Jan-2026) on top of a prior ~6.3% stake; ~10% stake per Bernstein (2026-11-16, reported); 13F Q3-2026 ~47.2M sh (~$4.1B market value). NVIDIA also backstops >$6B of unused CoreWeave capacity through Apr-2032.' },
  { id: 'nvda-nebius', investor: 'nvidia', investee: 'nebius', direction: 'downstream', instrument: 'equity + warrant', date: '2026-03-11',
    amountB: 2, amountKind: 'invested', pct: 9.3, grade: 'reported', sourceUrl: 'https://www.bnnbloomberg.ca/business/2026/03/11/nvidia-to-invest-us2-billion-in-neocloud-nebius-amid-ai-data-center-push/',
    basis: '$2B at $94.94 (~8.3% per Reuters); later 13G shows 9.3%. Partly pre-funded warrants.' },
  { id: 'nvda-intel', investor: 'nvidia', investee: 'intel', direction: 'upstream', instrument: 'equity', date: '2025-12-26',
    amountB: 5, amountKind: 'invested', pct: 4, grade: 'reported', sourceUrl: 'https://siliconangle.com/2025/12/29/nvidia-finalizes-5b-purchase-intel-shares/',
    basis: '214.8M sh at $23.28 ≈ 4%. Q3-2026 13F shows ~161M sh after a ~25% cut → ~3% now (estimate).' },
  { id: 'nvda-nokia', investor: 'nvidia', investee: 'nokia', direction: 'upstream', instrument: 'equity', date: '2025-10-28',
    amountB: 1, amountKind: 'invested', grade: 'reported', sourceUrl: SRC.nvda13fQ3,
    basis: '$1B (~2.9%) Oct-2025; Q3-2026 13F cut ~56% to ~72.9M ADS (~$0.74B).' },
  { id: 'nvda-synopsys', investor: 'nvidia', investee: 'synopsys', direction: 'upstream', instrument: 'equity', date: '2025-12-15',
    amountB: 2, amountKind: 'invested', grade: 'reported', sourceUrl: SRC.nvda13fQ3,
    basis: '$2B original (Dec-2025); Q3-2026 13F ~4.35M sh (~$1.89B) after ~10% cut.' },
  { id: 'nvda-nscale', investor: 'nvidia', investee: 'nscale', direction: 'downstream', instrument: 'equity', date: '2026-03-15',
    grade: 'reported', sourceUrl: null, basis: 'Nscale $2B Series C (Mar-2026, $14.6B valuation). ' + NVDA_Q3_HOLDINGS_NOTE },
  { id: 'nvda-lambda', investor: 'nvidia', investee: 'lambda', direction: 'downstream', instrument: 'equity', date: '2026-11-17',
    grade: 'reported', sourceUrl: null, basis: NVDA_Q3_HOLDINGS_NOTE },
  { id: 'nvda-crusoe', investor: 'nvidia', investee: 'crusoe', direction: 'downstream', instrument: 'equity', date: '2026-11-17',
    grade: 'reported', sourceUrl: null, basis: NVDA_Q3_HOLDINGS_NOTE },
  { id: 'nvda-ssi', investor: 'nvidia', investee: 'ssi', direction: 'downstream', instrument: 'equity', date: '2026-07-27',
    grade: 'reported', sourceUrl: 'https://siliconangle.com/?p=798095', basis: 'Strategic investment Jul-2026; amount and valuation undisclosed (aggregator $5B claims unverified).' },
  { id: 'nvda-tml', investor: 'nvidia', investee: 'tml', direction: 'downstream', instrument: 'equity', date: '2025-07-15',
    grade: 'reported', sourceUrl: 'https://builtin.com/articles/thinking-machines-lab-raises-2b-10b-valuation-20250623',
    basis: 'Participated in the $2B seed; reportedly ~half of a $4–6B round in talks at ≥$40B pre (not signed as of 2026-11-16).' },
  { id: 'nvda-reflection', investor: 'nvidia', investee: 'reflection', direction: 'downstream', instrument: 'equity', date: '2025-10-09',
    grade: 'reported', sourceUrl: 'https://techcrunch.com/2025/10/09/reflection-raises-2b-to-be-americas-open-frontier-ai-lab-challenging-deepseek',
    basis: 'Led the $2B Series B at $8B; NVIDIA’s own amount undisclosed.' },
  { id: 'nvda-mistral', investor: 'nvidia', investee: 'mistral', direction: 'downstream', instrument: 'equity', date: '2025-09-09',
    grade: 'reported', sourceUrl: SRC.mistralC, basis: 'Participated in Series A, B and C; amounts undisclosed.' },

  { id: 'nvda-sbenergy', investor: 'nvidia', investee: 'sb-energy', direction: 'upstream', instrument: 'equity', date: '2026-10-08',
    amountB: 3, amountKind: 'invested', grade: 'reported', sourceLabel: 'Icarus research library (2026-10-08)',
    basis: '~$3B investment in SB Energy (reported). Separately NVIDIA provides up to ~$105B of credit support for the OpenAI/SoftBank Ohio campus lease (WSJ) — a guarantee, not equity; not drawn.' },

  // ── SoftBank ──
  { id: 'sb-openai', investor: 'softbank', investee: 'openai', direction: 'downstream', instrument: 'equity', date: '2026-10-01',
    amountB: 64.6, amountKind: 'invested', pct: 13, pctLow: 13, pctHigh: 13.9, grade: 'official', sourceUrl: 'https://group.softbank/en/news/press/20261001',
    basis: 'Cumulative $64.6B ($34.6B pre-2026 + 3 × $10B tranches Apr/Jul/Oct-2026). ~13% per SoftBank; 13.9% per its TSE filing as reported by Bloomberg / The Information (2026-10-03).' },
  { id: 'sb-stargate', investor: 'softbank', investee: 'stargate', direction: 'upstream', instrument: 'commitment', date: '2025-01-21',
    amountB: 19, amountKind: 'conditional', pct: 40, pctGrade: 'reported', grade: 'reported', sourceUrl: 'https://datacenterdynamics.com/en/news/openai-and-softbank-to-both-invest-19bn-in-stargate-report',
    basis: 'Original Jan-2025 plan: SoftBank & OpenAI ~$19B each (~40% each), Oracle & MGX ~$7B each. 2026 reports describe control disputes; no confirmed restructuring.' },
  { id: 'sb-ampere', investor: 'softbank', investee: 'ampere', direction: 'upstream', instrument: 'acquisition', date: '2025-11-25',
    amountB: 6.5, amountKind: 'invested', pct: 100, grade: 'official', sourceUrl: 'https://group.softbank/en/news/press/20251126',
    basis: 'Acquisition completed; wholly owned.' },
  { id: 'sb-sbenergy', investor: 'softbank', investee: 'sb-energy', direction: 'upstream', instrument: 'equity', date: '2026-01-09',
    amountB: 0.5, amountKind: 'invested', grade: 'official', sourceUrl: 'https://openai.com/index/stargate-sb-energy-partnership/',
    basis: '$500M new money alongside OpenAI; SB Energy is SoftBank-controlled (% not disclosed).' },

  // ── AMD ──
  { id: 'amd-anthropic', investor: 'amd', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 2.5, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4, basis: 'IPO placement: 30,120,481 Class N at $83.' },
  { id: 'amd-anthropic-put', investor: 'amd', investee: 'anthropic', direction: 'downstream', instrument: 'commitment', date: '2026-07-15',
    amountB: 5, amountKind: 'conditional', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'Hardware Supply Agreement: AMD must buy up to $5.0B of Class N at Anthropic’s election if conditions are met (a put option). Month only.' },
  { id: 'amd-tml', investor: 'amd', investee: 'tml', direction: 'downstream', instrument: 'equity', date: '2025-07-15',
    grade: 'reported', sourceUrl: 'https://builtin.com/articles/thinking-machines-lab-raises-2b-10b-valuation-20250623', basis: 'Participated in the $2B seed; amount undisclosed.' },

  // ── Broadcom ──
  { id: 'avgo-anthropic', investor: 'broadcom', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 1, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4, basis: 'IPO placement: 12,048,192 Class N at $83.' },
  { id: 'avgo-anthropic-notes', investor: 'broadcom', investee: 'anthropic', direction: 'downstream', instrument: 'convertible (financing)', date: '2026-11-19',
    amountB: 42, amountKind: 'conditional', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'Up to $42B convertible notes (9% PIK) solely to finance rent on Broadcom TPU equipment leases; undrawn. A financing facility, not an equity purchase.' },

  // ── Meta ──
  { id: 'meta-scale', investor: 'meta', investee: 'scale-ai', direction: 'downstream', instrument: 'equity', date: '2025-06-13',
    amountB: 14.3, amountKind: 'invested', pct: 49, grade: 'reported', sourceUrl: 'https://fortune.com/2025/06/13/meta-scale-ai-alexandr-wang-superintelligence-team/',
    basis: 'Non-voting 49% for ~$14.3B; Scale valued >$29B. Alexandr Wang joined Meta.' },
  { id: 'meta-amd', investor: 'meta', investee: 'amd', direction: 'upstream', instrument: 'warrant', date: '2026-02-24',
    pct: 10, grade: 'reported', conditional: true, sourceUrl: 'https://fortune.com/2026/02/24/meta-signs-ai-chips-deal-that-could-go-up-to-100-billion-option-for-10-stake-in-amd/',
    basis: 'Warrant for up to 160M AMD shares at $0.01 (~10%), vesting with 1→6GW Instinct purchases and price hurdles to $600. Unvested.' },

  // ── Oracle ──
  { id: 'orcl-stargate', investor: 'oracle', investee: 'stargate', direction: 'downstream', instrument: 'commitment', date: '2025-01-21',
    amountB: 7, amountKind: 'conditional', grade: 'reported', sourceUrl: 'https://datacenterdynamics.com/en/news/openai-and-softbank-to-both-invest-19bn-in-stargate-report',
    basis: '~$7B equity contribution (The Information). Oracle’s main exposure to OpenAI is as ~$300B landlord, not equity.' },

  // ── OpenAI ──
  { id: 'oai-stargate', investor: 'openai', investee: 'stargate', direction: 'upstream', instrument: 'commitment', date: '2025-01-21',
    amountB: 19, amountKind: 'conditional', pct: 40, grade: 'reported', sourceUrl: 'https://datacenterdynamics.com/en/news/openai-and-softbank-to-both-invest-19bn-in-stargate-report',
    basis: 'See SoftBank row; OpenAI has operational responsibility. Jan-2025 plan, no confirmed restructuring.' },
  { id: 'oai-sbenergy', investor: 'openai', investee: 'sb-energy', direction: 'upstream', instrument: 'equity', date: '2026-01-09',
    amountB: 0.5, amountKind: 'invested', grade: 'official', sourceUrl: 'https://openai.com/index/stargate-sb-energy-partnership/',
    basis: '$500M; SB Energy builds/operates OpenAI’s 1.2GW Milam County, TX site.' },
  { id: 'oai-coreweave', investor: 'openai', investee: 'coreweave', direction: 'upstream', instrument: 'equity', date: '2025-03-10',
    amountB: 0.35, amountKind: 'invested', grade: 'official', sourceUrl: 'https://investors.coreweave.com/news/news-details/2025/CoreWeave-Announces-Agreement-with-OpenAI-to-Deliver-AI-Infrastructure/default.aspx',
    basis: '$350M of CoreWeave stock issued alongside the $11.9B contract.' },
  { id: 'oai-amd', investor: 'openai', investee: 'amd', direction: 'upstream', instrument: 'warrant', date: '2025-10-06',
    pct: 10, grade: 'official', conditional: true, sourceUrl: 'https://ir.amd.com/news-events/press-releases/detail/1260/amd-and-openai-announce-strategic-partnership-to-deploy-6-gigawatts-of-amd-gpus',
    basis: 'Warrant for up to 160M AMD shares at $0.01 (~10%), vesting on 1→6GW MI450 deployment + price hurdles to $600. None vested as of 2026-09-26.' },
  { id: 'oai-cerebras', investor: 'openai', investee: 'cerebras', direction: 'upstream', instrument: 'warrant (exercised)', date: '2026-07-15',
    pct: 4.22, grade: 'reported', sourceUrl: 'https://implicator.ai/openai-paid-100-for-a-4-2-cerebras-stake-weeks-before-ultrafast-launch',
    basis: 'Exercised vested warrants for ~$100: 10,033,508 sh = 4.22% (Cerebras 10-Q). Unvested warrants on ~23.4M more; potential ~10–11%.' },
  { id: 'tsmc-openai', investor: 'tsmc', investee: 'openai', direction: 'downstream', instrument: 'preferred (approved)', date: '2026-11-10',
    amountB: 0.5, amountKind: 'conditional', grade: 'official', sourceLabel: 'Icarus research library — TSMC board resolution (2026-11-10)',
    basis: 'TSMC board approved up to $500M of OpenAI Group PBC preferred stock. Also approved up to $500M of Anthropic IPO stock (= the $0.5B placement).' },

  // ── Anthropic ──
  { id: 'ant-akamai', investor: 'anthropic', investee: 'akamai', direction: 'upstream', instrument: 'warrant', date: '2026-09-24',
    pct: 5, grade: 'official', conditional: true, sourceUrl: 'https://www.akamai.com/newsroom/press-release/2026/akamai-announces-11-6-billion-multi-year-agreement-with-anthropic-to-support-growing-demand',
    basis: 'Warrant for up to ~5% of Akamai common at a $111.33 strike: ~2% vested immediately with the $11.6B commitment, ~3% more if expanded by up to $9B (Akamai 8-K, Sep-2026).' },
  { id: 'ant-dc-warrant', investor: 'anthropic', investee: 'undisclosed-dc', direction: 'upstream', instrument: 'warrant', date: '2026-09-30',
    amountB: 1.128, amountKind: 'marketValue', grade: 'official', sourceUrl: SRC.anthropic424b4,
    basis: 'Warrant in an unnamed private company received as a lease incentive; fair value $1.128B at 2026-09-30 (from $345M at 2025-12-31). Not cost.' },

  // ── Other strategic investors (not matrix rows; used in the money-flow chart) ──
  { id: 'mu-anthropic', investor: 'micron', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 1, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4, basis: 'IPO placement: 12,048,192 Class N at $83. Micron also joined Series H.' },
  { id: 'tsmc-anthropic', investor: 'tsmc', investee: 'anthropic', direction: 'downstream', instrument: 'equity', date: '2026-11-19',
    amountB: 0.5, amountKind: 'invested', grade: 'official', sourceUrl: SRC.anthropic424b4, basis: 'IPO placement via TSMC Partners: 6,024,096 Class N at $83.' },
  { id: 'mgx-stargate', investor: 'mgx', investee: 'stargate', direction: 'upstream', instrument: 'commitment', date: '2025-01-21',
    amountB: 7, amountKind: 'conditional', grade: 'reported', sourceUrl: 'https://datacenterdynamics.com/en/news/openai-and-softbank-to-both-invest-19bn-in-stargate-report', basis: 'MGX ~$7B (The Information).' },
  { id: 'asml-mistral', investor: 'asml', investee: 'mistral', direction: 'downstream', instrument: 'equity', date: '2025-09-09',
    amountB: 1.48, amountKind: 'invested', pct: 9.4, pctLow: 9.4, pctHigh: 11.1, pctGrade: 'estimate', grade: 'official', sourceUrl: SRC.mistralC,
    basis: '€1.3B lead of Series C (≈$1.48B at the derived 1.14 EUR/USD). ~11% after C, ~9.4% after D (estimate).' },
];

// Context lines shown under each power in the explorer (not stakes themselves).
export const POWER_NOTES = {
  nvidia: [
    { text: 'Q3-2026 13F: 8 public positions worth $48.33B; SpaceX 40.7% and Intel 40.1% of that book (market value).', grade: 'official', date: '2026-09-30', sourceUrl: SRC.nvda13fQ3 },
    { text: 'Private stakes totalled $65.5B at Q3 FY27 (reported, 2026-11-17).', grade: 'reported', date: '2026-11-17', sourceUrl: null },
    { text: 'Up to ~$105B credit support for the OpenAI/SoftBank Ohio lease (WSJ) — a guarantee, not equity or a purchase.', grade: 'reported', date: '2026-11-17', sourceLabel: 'Icarus research library — WSJ' },
  ],
  amazon: [
    { text: 'Anthropic convertible notes: $6.2B still outstanding, convertible only within a 12% ownership cap.', grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4 },
  ],
  broadcom: [
    { text: 'The $42B Anthropic note facility finances rent on Broadcom’s own TPU leases — vendor financing, not a stake.', grade: 'official', date: '2026-11-19', sourceUrl: SRC.anthropic424b4 },
  ],
};
