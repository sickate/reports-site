// Pure helpers: formatting and derivations from the curated data module.
import { ENTITIES, POWERS, LAYERS, EUR_USD, entityOwner } from '../data/meta.js';
import { LABS } from '../data/labs.js';
import { STAKES } from '../data/stakes.js';
import { COMPUTE } from '../data/compute.js';

// ── formatting ──
export function fmtB(v, cur = 'USD') {
  if (v == null || Number.isNaN(v)) return '—';
  const sym = cur === 'EUR' ? '€' : '$';
  if (Math.abs(v) >= 1000) return `${sym}${(v / 1000).toFixed(2)}T`;
  if (Math.abs(v) < 1) return `${sym}${Math.round(v * 1000)}M`;
  const s = Math.abs(v) >= 100 || Number.isInteger(v) ? Math.round(v).toString() : v.toFixed(1).replace(/\.0$/, '');
  return `${sym}${s}B`;
}
// Percent with up to `digits` decimals (trailing zeros trimmed).
export function fmtPct(v, digits = 2) {
  if (v == null) return '—';
  return `${parseFloat(Number(v).toFixed(digits))}%`;
}
export const fmtRange = (lo, hi, digits = 2) => `${fmtPct(lo, digits).slice(0, -1)}–${fmtPct(hi, digits)}`;
export const name = (id) => ENTITIES[id]?.name ?? id;
export const layerOf = (id) => ENTITIES[id]?.layer ?? 'app';
export const toUsd = (v, cur) => (cur === 'EUR' ? v * EUR_USD.rate : v);

// ── cap tables ──
// Bar width = pct when known, else pctLow with a dashed extension to pctHigh.
// Residual row = 100 − everything drawn (including extensions); its label shows the range.
export function capTableModel(rows, barGroups = {}) {
  const drawn = rows.filter((r) => !r.notDrawn && !r.residual && (r.pct != null || r.pctLow != null));
  const segs = [];
  for (const r of drawn) {
    const width = r.pct ?? r.pctLow;
    const ext = r.pct == null && r.pctHigh != null ? r.pctHigh - r.pctLow : 0;
    const g = r.barGroup && segs.find((s) => s.group === r.barGroup);
    if (g) { g.width += width; g.ext += ext; g.rows.push(r); g.lo += r.pctLow ?? width; g.hi += r.pctHigh ?? width; continue; }
    segs.push({ key: r.barGroup || r.holder, group: r.barGroup || null, label: r.barGroup ? barGroups[r.barGroup]?.label : r.holder,
      entity: r.entity, tone: r.barGroup ? barGroups[r.barGroup]?.tone : r.tone, width, ext, grade: r.grade, rows: [r],
      lo: r.pctLow ?? width, hi: r.pctHigh ?? width });
  }
  const used = segs.reduce((a, s) => a + s.width, 0);
  const usedHigh = segs.reduce((a, s) => a + s.width + s.ext, 0);
  const residualRow = rows.find((r) => r.residual);
  if (residualRow) {
    const width = Math.max(0, 100 - usedHigh);
    const hi = Math.max(0, 100 - used);
    segs.push({ key: 'residual', label: residualRow.holder, residual: true, width, ext: 0, grade: 'derived', rows: [residualRow], lo: width, hi });
    residualRow.computed = { lo: +width.toFixed(2), hi: +hi.toFixed(2) };
  }
  return segs;
}
export const segPctText = (s) => (s.ext > 0 || (s.residual && Math.abs(s.hi - s.lo) > 0.05) ? fmtRange(s.lo, s.hi, 1) : fmtPct(s.width, s.width < 10 ? 2 : 1));
export function rowPctText(r) {
  if (r.residual && r.computed) return Math.abs(r.computed.hi - r.computed.lo) > 0.05 ? fmtRange(r.computed.lo, r.computed.hi) : fmtPct(r.computed.lo);
  if (r.pct != null && r.pctLow != null && r.pctHigh != null && (r.pctLow !== r.pct || r.pctHigh !== r.pct)) return `${fmtPct(r.pct)} (${fmtRange(r.pctLow, r.pctHigh)})`;
  if (r.pct != null) return fmtPct(r.pct);
  if (r.pctLow != null) return fmtRange(r.pctLow, r.pctHigh);
  return 'undisclosed';
}
export function rowImplied(r, valuationB) {
  const p = r.residual ? r.computed && [r.computed.lo, r.computed.hi] : r.pct != null ? [r.pct, r.pct] : r.pctLow != null ? [r.pctLow, r.pctHigh] : null;
  if (!p || !valuationB) return null;
  return [(p[0] / 100) * valuationB, (p[1] / 100) * valuationB];
}

// ── stakes aggregation (investor × investee) ──
export function aggregateStakes(filter = () => true) {
  const map = new Map();
  for (const s of STAKES.filter(filter)) {
    const k = `${s.investor}→${s.investee}`;
    const a = map.get(k) || { key: k, investor: s.investor, investee: s.investee, direction: s.direction, layer: layerOf(s.investee),
      invested: 0, conditional: 0, marketValue: 0, pct: null, pctLow: null, pctHigh: null, pctGrade: null, warrant: false, condPct: false, records: [] };
    if (s.amountB != null) {
      if (s.amountKind === 'invested') a.invested += s.amountB;
      else if (s.amountKind === 'conditional') a.conditional += s.amountB;
      else if (s.amountKind === 'marketValue') a.marketValue += s.amountB;
    }
    if (a.pct == null && a.pctLow == null && (s.pct != null || s.pctLow != null)) {
      a.pct = s.pct ?? null; a.pctLow = s.pctLow ?? null; a.pctHigh = s.pctHigh ?? null; a.pctGrade = s.pctGrade || s.grade;
      a.condPct = !!s.conditional;
    }
    if (/warrant/.test(s.instrument)) a.warrant = true;
    a.records.push(s);
    map.set(k, a);
  }
  return [...map.values()];
}
export function aggAmountText(a) {
  if (a.invested > 0) return fmtB(+a.invested.toFixed(2));
  if (a.marketValue > 0) return `${fmtB(a.marketValue)} mv`;
  if (a.conditional > 0) return `≤${fmtB(a.conditional)}`;
  return null;
}
export function aggPctText(a) {
  const est = a.pctGrade === 'estimate' ? ' est.' : '';
  if (a.pct != null) return `${a.condPct ? '≤' : ''}${fmtPct(a.pct, 1)}${est}`;
  if (a.pctLow != null) return `${fmtRange(a.pctLow, a.pctHigh, 1)}${est}`;
  return null;
}
export const aggGrades = (a) => [...new Set(a.records.flatMap((r) => [r.grade, r.amountGrade, r.pctGrade]).filter(Boolean))];

// Matrix columns: every investee of a power, grouped by layer.
export function matrixModel() {
  const aggs = aggregateStakes((s) => POWERS.includes(s.investor));
  const cols = [];
  for (const layer of LAYERS) {
    const ids = [...new Set(aggs.filter((a) => a.layer === layer.id).map((a) => a.investee))];
    ids.sort((x, y) => sumFor(aggs, y) - sumFor(aggs, x));
    if (ids.length) cols.push({ layer, ids });
  }
  const cell = new Map(aggs.map((a) => [a.key, a]));
  return { cols, rows: POWERS, cell: (p, i) => cell.get(`${p}→${i}`) };
}
const sumFor = (aggs, id) => aggs.filter((a) => a.investee === id).reduce((t, a) => t + a.invested + a.conditional * 0.5 + a.marketValue * 0.5 + (a.pct || 0) * 0.01, 0);

// Sequential bins for closed $ invested (blue ramp #cde2fb → #0d366b).
export const SEQ_BINS = [
  { min: 0, max: 1, color: '#cde2fb', ink: '#0f172a', label: '<$1B' },
  { min: 1, max: 5, color: '#8fbcf2', ink: '#0f172a', label: '$1–5B' },
  { min: 5, max: 15, color: '#4f8fdc', ink: '#0f172a', label: '$5–15B' },
  { min: 15, max: 40, color: '#1f5fae', ink: '#f8fafc', label: '$15–40B' },
  { min: 40, max: Infinity, color: '#0d366b', ink: '#f8fafc', label: '≥$40B' },
];
export const seqBin = (v) => SEQ_BINS.find((b) => v >= b.min && v < b.max) || SEQ_BINS[SEQ_BINS.length - 1];

// ── sphere explorer ──
export function sphereFor(power) {
  const aggs = aggregateStakes((s) => s.investor === power);
  const byAmt = (a, b) => (b.invested + b.conditional + b.marketValue) - (a.invested + a.conditional + a.marketValue) || (b.pct || b.pctHigh || 0) - (a.pct || a.pctHigh || 0);
  const up = aggs.filter((a) => a.direction === 'upstream').sort(byAmt);
  const down = aggs.filter((a) => a.direction === 'downstream').sort(byAmt);
  const investedIn = aggregateStakes((s) => s.investee === power).sort(byAmt);
  const buys = COMPUTE.filter((c) => c.buyer === power);
  const sells = COMPUTE.filter((c) => entityOwner(c.supplier) === power || c.supplier === power);
  const totals = {
    invested: aggs.reduce((t, a) => t + a.invested, 0),
    conditional: aggs.reduce((t, a) => t + a.conditional, 0),
    marketValue: aggs.reduce((t, a) => t + a.marketValue, 0),
    positions: aggs.length,
  };
  const max = Math.max(1, ...aggs.map((a) => a.invested + a.conditional + a.marketValue));
  return { up, down, investedIn, buys: groupCompute(buys, 'supplier'), sells: groupCompute(sells, 'buyer'), totals, max };
}

// Group compute rows by counterparty; $ deals vs GW-only chips.
export function groupCompute(rows, by) {
  const map = new Map();
  for (const r of rows) {
    const k = r[by];
    const g = map.get(k) || { id: k, rows: [], firm: 0, soft: 0, talks: 0, gw: [] };
    g.rows.push(r);
    if (r.valueB != null) {
      if (r.valueKind === 'minimum') g.firm += r.valueB;
      else if (r.valueKind === 'talks') g.talks += r.valueB;
      else g.soft += r.valueB;
    }
    if (r.gw != null) g.gw.push(r);
    map.set(k, g);
  }
  const list = [...map.values()];
  const dollars = list.filter((g) => g.firm + g.soft + g.talks > 0).sort((a, b) => b.firm + b.soft + b.talks - (a.firm + a.soft + a.talks));
  const gwOnly = list.filter((g) => g.firm + g.soft + g.talks === 0);
  return { dollars, gwOnly, max: Math.max(1, ...dollars.map((g) => g.firm + g.soft + g.talks)) };
}

// ── money flow (two-stage) ──
const FLOW_LABS = ['openai', 'anthropic', 'spacex', 'mistral'];
export function flowModel({ topInvestors = 5, topSuppliers = 8 } = {}) {
  const links1 = [];
  const named = {};
  for (const s of STAKES) {
    if (!FLOW_LABS.includes(s.investee) || s.amountKind !== 'invested' || s.amountB == null) continue;
    links1.push({ from: s.investor, to: s.investee, value: s.amountB, records: [s] });
    named[s.investee] = (named[s.investee] || 0) + s.amountB;
  }
  // merge duplicate pairs
  const merged = new Map();
  for (const l of links1) {
    const k = l.from + '→' + l.to;
    const m = merged.get(k);
    if (m) { m.value += l.value; m.records.push(...l.records); } else merged.set(k, { ...l });
  }
  let stage1 = [...merged.values()];
  const invTotals = {};
  for (const l of stage1) invTotals[l.from] = (invTotals[l.from] || 0) + l.value;
  const keep = new Set(Object.entries(invTotals).sort((a, b) => b[1] - a[1]).slice(0, topInvestors).map(([k]) => k));
  stage1 = foldLinks(stage1, (id) => (keep.has(id) ? id : 'other-strategic'), 'from');
  // residual nodes per lab
  for (const lab of LABS.filter((l) => FLOW_LABS.includes(l.id))) {
    const rounds = lab.rounds.filter((r) => ['primary', 'convertible', 'ipo', 'debt+equity'].includes(r.kind) && r.amount != null);
    const raised = toUsd(rounds.reduce((t, r) => t + (r.equityAmount ?? r.amount), 0), lab.currency);
    const pub = toUsd(rounds.reduce((t, r) => t + (r.publicB || 0), 0), lab.currency);
    if (pub > 0) stage1.push({ from: 'ipo-public', to: lab.id, value: pub, derivedNote: `IPO shares sold to the public (${fmtB(pub)}).` });
    const rest = raised - pub - (named[lab.id] || 0);
    if (rest > 0.05) stage1.push({ from: 'other-investors', to: lab.id, value: rest,
      derivedNote: `Derived residual: equity-type rounds (${fmtB(+raised.toFixed(1))}) − named strategic investors (${fmtB(+(named[lab.id] || 0).toFixed(1))})${pub ? ` − IPO public (${fmtB(pub)})` : ''}. Approximate: SoftBank’s total includes secondary purchases and round tranches overlap.` });
    lab._raisedUsd = raised;
  }
  // stage 2: labs → suppliers (contract $, excluding talks)
  let stage2 = [];
  for (const c of COMPUTE) {
    if (!FLOW_LABS.includes(c.buyer) || c.valueB == null || c.valueKind === 'talks') continue;
    stage2.push({ from: c.buyer, to: c.supplier, value: c.valueB, kind: c.valueKind === 'minimum' ? 'firm' : 'soft', records: [c] });
  }
  const m2 = new Map();
  for (const l of stage2) {
    const k = l.from + '→' + l.to + '·' + l.kind;
    const m = m2.get(k);
    if (m) { m.value += l.value; m.records.push(...l.records); } else m2.set(k, { ...l });
  }
  stage2 = [...m2.values()];
  const supTotals = {};
  for (const l of stage2) supTotals[l.to] = (supTotals[l.to] || 0) + l.value;
  const keepS = new Set(Object.entries(supTotals).sort((a, b) => b[1] - a[1]).slice(0, topSuppliers).map(([k]) => k));
  stage2 = foldLinks(stage2, (id) => (keepS.has(id) ? id : 'other-suppliers'), 'to');
  return { stage1, stage2, labs: FLOW_LABS };
}
function foldLinks(links, mapId, side) {
  const out = new Map();
  for (const l of links) {
    const id = mapId(l[side]);
    const nl = { ...l, [side]: id, records: [...(l.records || [])], members: id !== l[side] ? [l[side]] : [] };
    const k = nl.from + '→' + nl.to + '·' + (nl.kind || '');
    const m = out.get(k);
    if (m) { m.value += nl.value; m.records.push(...nl.records); m.members.push(...nl.members); } else out.set(k, nl);
  }
  return [...out.values()];
}
