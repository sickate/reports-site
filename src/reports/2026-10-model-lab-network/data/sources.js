// Caveats and the deduplicated source list (built from every record that cites a URL).
import { LABS, SMALL_LABS } from './labs.js';
import { STAKES, POWER_NOTES } from './stakes.js';
import { COMPUTE, COMPUTE_TOTAL_NOTES } from './compute.js';

export const CAVEATS = [
  'Anthropic figures come from its SEC 424B4 prospectus (filed 2026-11-19) — the highest-confidence numbers on this page.',
  'OpenAI is private. Only Microsoft (10-Q, 24%) and SoftBank (company IR, ~13%) disclose current stakes; the Foundation, NVIDIA and Amazon figures are estimates or reported.',
  'OpenAI’s Nov-2026 round (target ~$20B at $1.25T pre-money) is shown as in progress; its first close was below $20B and the final close is undisclosed.',
  'Amounts on different bases are never summed without a label: closed equity at cost ≠ up-to / conditional commitments ≠ 13F market value ≠ compute contract value.',
  'Compute contract values are multi-year totals (minimums or ceilings), not annual spend. GW-only deals are shown as GW chips, never converted to $.',
  'xAI has no standalone cap table since the 2026-02-02 SpaceX merger; SpaceX holders are shown as a parent layer. Unknown holders are folded into “Other / undisclosed”, never drawn as guesses.',
  'Mistral reports in EUR; USD equivalents use the derived rate 1 EUR ≈ 1.14 USD implied by “€21B ≈ $24B”.',
  'Stargate LLC ownership (OpenAI ~40%, SoftBank ~40%, Oracle/MGX ~$7B each) is from Jan-2025 reporting; 2026 reports describe disputes but no confirmed restructuring.',
  'Rows citing “Icarus research library” come from the owner’s research library; where no public URL is given, the date and underlying publication are named instead.',
  'Low-confidence items (aggregator-only or talks): Reflection AI 2026 Series C, OpenAI Aug-2026 tender, Thinking Machines round in talks, Meta–Oracle $20B.',
];

export function collectSources() {
  const map = new Map();
  const add = (url, label, date, what) => {
    const key = url || label;
    if (!key) return;
    const prev = map.get(key) || { url: url || null, label: label || null, dates: new Set(), uses: [] };
    if (date) prev.dates.add(date);
    prev.uses.push(what);
    map.set(key, prev);
  };
  for (const lab of LABS) {
    for (const v of [lab.valuation, lab.valuationAlt].filter(Boolean)) add(v.sourceUrl, v.sourceLabel, v.date, `${lab.name} valuation`);
    for (const r of [...lab.capTable, ...(lab.parent?.capTable ?? [])]) add(r.sourceUrl, r.sourceLabel, r.date, `${lab.name} cap table: ${r.holder}`);
    for (const r of lab.rounds) add(r.sourceUrl, r.sourceLabel, r.date, `${lab.name} round: ${r.name}`);
  }
  for (const c of SMALL_LABS) add(c.sourceUrl, null, c.date, c.name);
  for (const s of STAKES) add(s.sourceUrl, s.sourceLabel, s.date, `Stake ${s.investor} → ${s.investee}`);
  for (const [power, notes] of Object.entries(POWER_NOTES)) for (const n of notes) add(n.sourceUrl, n.sourceLabel, n.date, `${power} note`);
  for (const c of COMPUTE) add(c.sourceUrl, c.sourceLabel, c.date, `Compute ${c.buyer} → ${c.supplier}`);
  for (const [buyer, n] of Object.entries(COMPUTE_TOTAL_NOTES)) add(n.sourceUrl, n.sourceLabel, n.date, `Compute total ${buyer}`);
  return [...map.values()]
    .map((s) => ({ ...s, dates: [...s.dates].sort(), host: s.url ? new URL(s.url).hostname.replace(/^www\./, '') : null }))
    .sort((a, b) => (a.host || 'zzz' + a.label).localeCompare(b.host || 'zzz' + b.label));
}
