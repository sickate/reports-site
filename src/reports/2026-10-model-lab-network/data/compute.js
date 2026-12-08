// Compute purchase commitments: buyer → supplier (USD billions, contract value over term).
//
// valueKind
//   'minimum'  – take-or-pay / minimum obligation           → solid bar
//   'up-to'    – ceiling, terminable, contingent or optional → outlined bar
//   'expected' – expected spend, no fixed $ commitment       → outlined bar
//   'plan'     – capex programme rather than a purchase contract → outlined bar
//   'talks'    – unsigned                                    → dashed outline
// Deals with only a GW figure have valueB: null and are drawn as GW chips, never on the $ axis.
// `status` is the display tag. `alt` records earlier/different figures shown in tooltips.

import { SRC } from './labs.js';

const A = SRC.anthropic424b4;

export const COMPUTE_BUYERS = ['anthropic', 'openai', 'meta', 'microsoft'];

export const COMPUTE_TOTAL_NOTES = {
  anthropic: { text: '~$901B of compute obligations in the 424B4 (incl. $451.2B of leases not yet commenced; ~$186.2B terminable/contingent) plus $150–175B unfixed. The earlier S-1 said $518B. Per-supplier figures above are the 424B4 minimums / ceilings.', grade: 'official', date: '2026-11-19', sourceUrl: A },
  openai: { text: 'Totals differ by definition: ~$1.15T contracted per supplier filings/reports (2026-08) vs ~$750B through 2030 (2026-12 podcast estimate). We show per-supplier figures only — they are not summed.', grade: 'reported', date: '2026-12-08', sourceLabel: 'Icarus research library' },
  meta: { text: 'Meta mostly builds its own datacenters; these are its disclosed third-party cloud contracts.', grade: 'reported', date: '2026-04-09', sourceUrl: null },
  microsoft: { text: 'Microsoft rents neocloud capacity to serve its own and OpenAI demand: ~$70.9B across three neoclouds (up-to amounts from supplier filings).', grade: 'reported', date: '2026-11-30', sourceUrl: 'https://fourweekmba.com/ai-how-microsoft-rents-ai-capacity-3-neocloud-deals-70-9b/' },
};

export const COMPUTE = [
  // ── Anthropic (424B4, official) ──
  { id: 'ant-broadcom', buyer: 'anthropic', supplier: 'broadcom', valueB: 161.2, valueKind: 'minimum', status: 'committed', term: '5 yr', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: 'Five-year master TPU equipment finance leases; aggregate rent ~$161.2B ex-interest, for dedicated DCs operated by others. Online 2026–27.' },
  { id: 'ant-gcloud', buyer: 'anthropic', supplier: 'google-cloud', valueB: 121.3, valueKind: 'minimum', status: 'take-or-pay', term: 'Apr-2026 → Jul-2033', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: '≥ ~$121.3B hosting agreement, take-or-pay with true-up. Additional 2028–31 TPU compute est. $125–150B is unfixed.', alt: 'Earlier reported: $111.1B.' },
  { id: 'ant-spacex', buyer: 'anthropic', supplier: 'spacex-ai', valueB: 120.5, valueKind: 'up-to', status: 'up to · cancellable', term: 'to 2029', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: 'SpaceX AI (ex-xAI) NVIDIA-GPU compute incl. Colossus 1: up to $120.5B, ~$3.1B/month when fully delivered; cancellable on 90 days’ notice after Jan/Mar-2027.', alt: 'Earlier reported: $1.25B/month to May-2029 (~$45B).' },
  { id: 'ant-aws', buyer: 'anthropic', supplier: 'aws', valueB: 110, valueKind: 'minimum', gw: 5, status: 'take-or-pay', term: 'May-2026 → Apr-2036', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: '≥ $110B, take-or-pay; up to 5GW (Trainium).' },
  { id: 'ant-fluidstack', buyer: 'anthropic', supplier: 'fluidstack', valueB: 50, valueKind: 'plan', status: 'capex programme', date: '2025-11-12', grade: 'official', sourceUrl: 'https://www.anthropic.com/news/anthropic-invests-50-billion-in-american-ai-infrastructure',
    basis: '$50B of Anthropic-owned US datacenters (TX, NY) built/operated with Fluidstack. A capex plan, not a purchase contract; 424B4 gives no $ for the Fluidstack agreement.' },
  { id: 'ant-azure', buyer: 'anthropic', supplier: 'azure', valueB: 47.2, valueKind: 'minimum', gw: 1, status: 'committed', term: 'Nov-2026 → Jun-2033', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: '$47.2–49.2B regardless of usage (originally $30B + up to 1GW, Nov-2025; amended Feb–Nov 2026).', alt: 'Earlier reported: $30–31.4B (2026-10).' },
  { id: 'ant-nscale', buyer: 'anthropic', supplier: 'nscale', valueB: 44.6, valueKind: 'up-to', status: 'up to · financing-contingent', term: 'to 2033', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: 'Up to ~$44.6B of NVIDIA-GPU services; pay as delivered; contingent on Nscale financing.' },
  { id: 'ant-lambda-firm', buyer: 'anthropic', supplier: 'lambda', valueB: 6.4, valueKind: 'minimum', status: 'committed', term: 'to 2034', date: '2026-11-19', grade: 'derived', sourceUrl: A,
    basis: '$41.3B total (May/Jun/Aug 2026) minus the $34.9B terminable August agreement.' },
  { id: 'ant-lambda-term', buyer: 'anthropic', supplier: 'lambda', valueB: 34.9, valueKind: 'up-to', status: 'terminable', term: 'to 2034', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: 'August agreement currently terminable (Lambda missed a facility-lease deadline); neither side has terminated.' },
  { id: 'ant-amd', buyer: 'anthropic', supplier: 'amd', valueB: 20, valueKind: 'expected', status: '>$20B expected', term: '2027 tranche', date: '2026-11-19', grade: 'official', sourceUrl: A,
    basis: '>$20B expected for the initial 2027 tranche of Helios racks; option for about the same again; no fixed $ commitment.' },
  { id: 'ant-akamai', buyer: 'anthropic', supplier: 'akamai', valueB: 11.6, valueKind: 'minimum', status: 'committed', term: '7 yr', date: '2026-09-24', grade: 'official', sourceUrl: 'https://www.akamai.com/newsroom/press-release/2026/akamai-announces-11-6-billion-multi-year-agreement-with-anthropic-to-support-growing-demand',
    basis: 'CPU-focused cloud; expandable by up to $9B (to ~$20B). Paired with an Akamai warrant.' },
  { id: 'ant-nvidia', buyer: 'anthropic', supplier: 'nvidia', valueB: null, gw: 1, status: 'up to 1GW', date: '2025-11-18', grade: 'official', sourceUrl: 'https://blogs.nvidia.com/blog/microsoft-nvidia-anthropic-announce-partnership/',
    basis: 'Up to 1GW of Grace Blackwell / Vera Rubin, delivered via Azure and others.' },

  // ── OpenAI ──
  { id: 'oai-oracle', buyer: 'openai', supplier: 'oracle', valueB: 300, valueKind: 'minimum', gw: 4.5, status: 'committed (reported $)', term: '~5 yr', date: '2025-09-23', grade: 'reported', sourceUrl: 'https://www.stocktitan.net/articles/openai-suppliers-nvidia-amd-broadcom-contracts-december-2026',
    basis: '~$300B over ~5 years (WSJ figure). OpenAI officially states 4.5GW with Oracle; Oracle filings do not name the customer.' },
  { id: 'oai-azure', buyer: 'openai', supplier: 'azure', valueB: 250, valueKind: 'minimum', status: 'committed', date: '2025-10-28', grade: 'official', sourceUrl: 'https://blogs.microsoft.com/blog/2025/10/28/the-next-chapter-of-the-microsoft-openai-partnership/',
    basis: 'Incremental $250B Azure commitment at the Oct-2025 recap.' },
  { id: 'oai-aws-1', buyer: 'openai', supplier: 'aws', valueB: 38, valueKind: 'minimum', status: 'committed', term: '7 yr', date: '2025-11-03', grade: 'official', sourceUrl: 'https://www.stocktitan.net/articles/openai-suppliers-nvidia-amd-broadcom-contracts-december-2026',
    basis: 'Original multi-year deal (Amazon release, 2025-11-03).' },
  { id: 'oai-aws-2', buyer: 'openai', supplier: 'aws', valueB: 100, valueKind: 'minimum', gw: 2, status: 'committed (reported $)', term: '8 yr', date: '2026-02-27', grade: 'reported', sourceUrl: SRC.bbgOai852,
    basis: 'Expansion tied to Amazon’s $50B equity; ~2GW Trainium. ~$138B total with AWS.' },
  { id: 'oai-coreweave', buyer: 'openai', supplier: 'coreweave', valueB: 22.4, valueKind: 'up-to', status: 'up to', term: 'to 2031', date: '2025-09-25', grade: 'official', sourceUrl: 'https://investors.coreweave.com/news/news-details/2025/CoreWeave-Announces-Agreement-with-OpenAI-to-Deliver-AI-Infrastructure/default.aspx',
    basis: 'Up to $11.9B (Mar-2025) + $4B (May-2025) + $6.5B (Sep-2025).' },
  { id: 'oai-cerebras', buyer: 'openai', supplier: 'cerebras', valueB: 20, valueKind: 'minimum', gw: 0.75, status: '>$20B', term: '3 yr', date: '2026-04-17', grade: 'reported', sourceUrl: 'https://www.thestar.com.my/tech/tech-news/2026/04/17/openai-to-spend-more-than-20-billion-on-cerebras-chips-receive-stake-the-information-reports',
    basis: '>$20B over 3 years, 750MW committed + option for 1.25GW more. OpenAI = 34% of Cerebras Q3-2026 revenue.' },
  { id: 'oai-broadcom', buyer: 'openai', supplier: 'broadcom', valueB: null, gw: 10, status: 'term sheet', term: 'H2-2026 → 2029', date: '2025-10-13', grade: 'reported', sourceUrl: 'https://www.stocktitan.net/articles/openai-suppliers-nvidia-amd-broadcom-contracts-december-2026',
    basis: '10GW custom accelerators; term sheet; no $ disclosed.' },
  { id: 'oai-amd', buyer: 'openai', supplier: 'amd', valueB: null, gw: 6, status: 'committed', date: '2025-10-06', grade: 'official', sourceUrl: 'https://ir.amd.com/news-events/press-releases/detail/1260/amd-and-openai-announce-strategic-partnership-to-deploy-6-gigawatts-of-amd-gpus',
    basis: 'Up to 6GW Instinct, first 1GW MI450 from H2-2026; AMD: “tens of billions” of revenue. Paired with a 160M-share warrant.' },
  { id: 'oai-nvidia', buyer: 'openai', supplier: 'nvidia', valueB: null, gw: 10, status: 'LOI', date: '2025-09-22', grade: 'official', sourceUrl: 'https://openai.com/index/scaling-ai-for-everyone/',
    basis: '≥10GW letter of intent (Sep-2025); no binding chip order disclosed. JPMorgan (2026-12) frames 5GW as Vera Rubin.' },
  { id: 'oai-sbe-ohio', buyer: 'openai', supplier: 'sb-energy', valueB: null, gw: 4.25, gwHigh: 8, status: '20-yr lease', date: '2026-12-06', grade: 'reported', sourceLabel: 'Icarus research library — JPMorgan (2026-12-06)',
    basis: 'Ohio campus built by SB Energy on 20-year leases: 4.25GW initial (option to 8GW) vs 8GW per JPMorgan — sources differ. NVIDIA guarantees up to ~$105B of the lease/power payments (WSJ).' },
  { id: 'oai-sbe-milam', buyer: 'openai', supplier: 'sb-energy', valueB: null, gw: 1.2, status: 'site', date: '2026-01-09', grade: 'official', sourceUrl: 'https://openai.com/index/stargate-sb-energy-partnership/',
    basis: 'Milam County, TX 1.2GW site built/operated by SB Energy.' },

  // ── Meta ──
  { id: 'meta-coreweave', buyer: 'meta', supplier: 'coreweave', valueB: 35.2, valueKind: 'minimum', status: 'committed', term: 'to Dec-2032', date: '2026-04-09', grade: 'reported', sourceUrl: 'https://thenextweb.com/news/meta-coreweave-21-billion-ai-cloud-deal',
    basis: '$14.2B (Sep-2025) + $21B (Apr-2026).' },
  { id: 'meta-nebius-firm', buyer: 'meta', supplier: 'nebius', valueB: 12, valueKind: 'minimum', status: 'committed', term: '5 yr', date: '2026-03-16', grade: 'reported', sourceUrl: 'https://www.bloomberg.com/news/articles/2026-03-16/meta-to-spend-up-to-27-billion-on-ai-infrastructure-from-nebius',
    basis: '$12B dedicated capacity from early 2027.' },
  { id: 'meta-nebius-opt', buyer: 'meta', supplier: 'nebius', valueB: 15, valueKind: 'up-to', status: 'up to', term: '5 yr', date: '2026-03-16', grade: 'reported', sourceUrl: 'https://www.bloomberg.com/news/articles/2026-03-16/meta-to-spend-up-to-27-billion-on-ai-infrastructure-from-nebius',
    basis: 'Up to $15B more on top of the $12B (≤$27B total).' },
  { id: 'meta-gcloud', buyer: 'meta', supplier: 'google-cloud', valueB: 10, valueKind: 'minimum', status: '≥$10B', term: '6 yr', date: '2025-08-22', grade: 'reported', sourceUrl: 'https://www.bloomberg.com/news/articles/2025-08-22/meta-signs-10-billion-google-cloud-computing-deal-amid-ai-race',
    basis: 'Minimum $10B over 6 years.' },
  { id: 'meta-oracle', buyer: 'meta', supplier: 'oracle', valueB: 20, valueKind: 'talks', status: 'talks only', date: '2025-09-19', grade: 'reported', sourceUrl: 'https://www.bloomberg.com/news/articles/2025-09-19/oracle-in-talks-with-meta-on-20-billion-ai-cloud-computing-deal',
    basis: 'Only “in talks” reporting found; signing not confirmed.' },
  { id: 'meta-amd', buyer: 'meta', supplier: 'amd', valueB: null, gw: 6, status: 'committed', term: '5 yr', date: '2026-02-24', grade: 'reported', sourceUrl: 'https://fortune.com/2026/02/24/meta-signs-ai-chips-deal-that-could-go-up-to-100-billion-option-for-10-stake-in-amd/',
    basis: 'Up to 6GW Instinct; value estimates $60B to >$100B (undisclosed). Paired with a 160M-share warrant.' },

  // ── Microsoft (as buyer) ──
  { id: 'msft-nscale', buyer: 'microsoft', supplier: 'nscale', valueB: 43.8, valueKind: 'up-to', status: 'up to', term: 'to 2033', date: '2026-11-30', grade: 'reported', sourceUrl: 'https://fourweekmba.com/ai-how-microsoft-rents-ai-capacity-3-neocloud-deals-70-9b/',
    basis: 'Up to ~$43.8B per Nscale S-1 (earlier reported $23B). Nov-2026: Microsoft declined an option to double Texas capacity.' },
  { id: 'msft-nebius', buyer: 'microsoft', supplier: 'nebius', valueB: 17.4, valueKind: 'up-to', status: 'up to', term: 'to 2031', date: '2025-09-08', grade: 'reported', sourceUrl: 'https://fourweekmba.com/ai-how-microsoft-rents-ai-capacity-3-neocloud-deals-70-9b/',
    basis: 'Up to $17.4B per Nebius 20-F (announced as up to $19.4B).' },
  { id: 'msft-iren', buyer: 'microsoft', supplier: 'iren', valueB: 9.7, valueKind: 'minimum', status: 'committed', term: '5 yr', date: '2025-11-15', grade: 'reported', sourceUrl: 'https://fourweekmba.com/ai-how-microsoft-rents-ai-capacity-3-neocloud-deals-70-9b/',
    basis: '~$9.7B through 2031 per IREN 10-K. Month only.' },

  // ── Other buyers (shown in the sphere explorer only) ──
  { id: 'goog-spacex', buyer: 'google', supplier: 'spacex-ai', valueB: 30, valueKind: 'up-to', status: 'cancellable', term: 'Oct-2026 → Jun-2029', date: '2026-06-05', grade: 'reported', sourceUrl: 'https://techcrunch.com/2026/06/05/google-will-pay-spacex-920m-per-month-for-compute/',
    basis: '$920M/month (~110k NVIDIA GPUs) per SpaceX filing; cancellable on 90 days’ notice after 2026-12-31.' },
  { id: 'nvda-coreweave-backstop', buyer: 'nvidia', supplier: 'coreweave', valueB: 6.3, valueKind: 'up-to', status: 'capacity backstop', term: 'to Apr-2032', date: '2025-09-15', grade: 'reported', sourceUrl: 'https://www.bloomberg.com/news/articles/2026-01-26/nvidia-invests-another-2-billion-in-coreweave-offers-new-chip',
    basis: 'NVIDIA agreed to buy >$6B of unused CoreWeave capacity through Apr-2032 (backstop, ~$6.3B initial).' },
  { id: 'spacex-nvidia', buyer: 'spacex', supplier: 'nvidia', valueB: null, gw: 10, status: 'reported target', date: '2026-08-15', grade: 'reported', sourceUrl: 'https://fortune.com/2026/08/15/nvidia-21-billion-spacex-stake-30-billion-intel-shares/',
    basis: 'Reported SpaceX/xAI commitment to NVIDIA Vera Rubin targeting ~10GW by 2027; low confidence, no $.' },
];
