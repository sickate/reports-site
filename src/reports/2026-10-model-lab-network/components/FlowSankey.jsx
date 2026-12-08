import { useMemo, useState } from 'react';
import { entityColor, NEUTRAL } from '../data/meta.js';
import { flowModel, fmtB, name } from '../lib/derive.js';
import { useTip } from './ui.jsx';

const W = 980; const H = 620; const TOP = 54; const NODE_W = 12; const GAP = 12;
const X = [190, 470, 770];
const LEFT_ORDER = ['softbank', 'amazon', 'nvidia', 'microsoft', 'google', 'other-strategic', 'ipo-public', 'other-investors'];
const LABEL = {
  'other-strategic': 'Other strategics',
  'ipo-public': 'IPO public buyers',
  'other-investors': 'VCs, funds & others',
  'other-suppliers': 'Other suppliers',
};
const nodeName = (id) => LABEL[id] || name(id);
const nodeColor = (id) => (LABEL[id] ? NEUTRAL : entityColor(id));

function layout() {
  const { stage1, stage2, labs } = flowModel();
  const sum = (links, side, id) => links.filter((l) => l[side] === id).reduce((t, l) => t + l.value, 0);
  const left = LEFT_ORDER.filter((id) => stage1.some((l) => l.from === id));
  const mid = labs;
  const rightIds = [...new Set(stage2.map((l) => l.to))];
  // Order suppliers by the lab that spends most with them, then by size; "Other" last.
  const rightKey = (id) => {
    if (id === 'other-suppliers') return [9, 0];
    const byLab = mid.map((lab) => sum(stage2.filter((l) => l.from === lab), 'to', id));
    const top = byLab.indexOf(Math.max(...byLab));
    return [top, -sum(stage2, 'to', id)];
  };
  const right = rightIds.sort((a, b) => { const ka = rightKey(a); const kb = rightKey(b); return ka[0] - kb[0] || ka[1] - kb[1]; });
  const size = {
    left: Object.fromEntries(left.map((id) => [id, sum(stage1, 'from', id)])),
    midIn: Object.fromEntries(mid.map((id) => [id, sum(stage1, 'to', id)])),
    midOut: Object.fromEntries(mid.map((id) => [id, sum(stage2, 'from', id)])),
    right: Object.fromEntries(right.map((id) => [id, sum(stage2, 'to', id)])),
  };
  const midSize = Object.fromEntries(mid.map((id) => [id, Math.max(size.midIn[id], size.midOut[id])]));
  const avail = H - TOP - 20;
  const colTotal = (ids, s) => ids.reduce((t, id) => t + s[id], 0);
  const k = Math.min(
    (avail - GAP * (left.length - 1)) / colTotal(left, size.left),
    (avail - GAP * (mid.length - 1)) / colTotal(mid, midSize),
    (avail - GAP * (right.length - 1)) / colTotal(right, size.right),
  );
  const place = (ids, s, col) => {
    const total = ids.reduce((t, id) => t + Math.max(2, s[id] * k), 0) + GAP * (ids.length - 1);
    let y = TOP + (avail - total) / 2;
    const out = {};
    for (const id of ids) { const h = Math.max(2, s[id] * k); out[id] = { id, x: X[col], y, h, value: s[id] }; y += h + GAP; }
    return out;
  };
  const L = place(left, size.left, 0);
  const M = place(mid, midSize, 1);
  const R = place(right, size.right, 2);
  // Stack link ends inside each node.
  const cursor = {};
  const take = (key, start, h) => { const y = (cursor[key] ?? start); cursor[key] = y + h; return y; };
  const midIdx = (id) => mid.indexOf(id);
  const s1 = [...stage1].sort((a, b) => left.indexOf(a.from) - left.indexOf(b.from) || midIdx(a.to) - midIdx(b.to));
  const links = [];
  for (const l of [...s1].sort((a, b) => left.indexOf(a.from) - left.indexOf(b.from) || midIdx(a.to) - midIdx(b.to))) {
    const h = Math.max(0.6, l.value * k);
    links.push({ ...l, stage: 1, h, y0: take('L' + l.from, L[l.from].y, h), y1: 0 });
  }
  for (const l of links.slice().sort((a, b) => midIdx(a.to) - midIdx(b.to) || left.indexOf(a.from) - left.indexOf(b.from))) {
    l.y1 = take('Mi' + l.to, M[l.to].y, l.h);
  }
  const s2 = [...stage2].sort((a, b) => midIdx(a.from) - midIdx(b.from) || right.indexOf(a.to) - right.indexOf(b.to) || (a.kind === 'firm' ? -1 : 1));
  const l2 = s2.map((l) => { const h = Math.max(0.6, l.value * k); return { ...l, stage: 2, h, y0: take('Mo' + l.from, M[l.from].y, h), y1: 0 }; });
  for (const l of l2.slice().sort((a, b) => right.indexOf(a.to) - right.indexOf(b.to) || midIdx(a.from) - midIdx(b.from) || (a.kind === 'firm' ? -1 : 1))) {
    l.y1 = take('R' + l.to, R[l.to].y, l.h);
  }
  return { L, M, R, links: [...links, ...l2], size, k };
}

const band = (x0, y0, x1, y1, h) => {
  const xm = (x0 + x1) / 2;
  return `M${x0},${y0} C${xm},${y0} ${xm},${y1} ${x1},${y1} L${x1},${y1 + h} C${xm},${y1 + h} ${xm},${y0 + h} ${x0},${y0 + h} Z`;
};

export default function FlowSankey() {
  const g = useMemo(layout, []);
  const tip = useTip();
  const [hot, setHot] = useState(null);
  const linkTip = (l) => {
    const rec = l.records || [];
    return l.stage === 1 ? {
      title: `${nodeName(l.from)} → ${name(l.to)}`,
      value: `${fmtB(+l.value.toFixed(1))} equity`,
      lines: l.derivedNote ? [l.derivedNote] : [
        ...(l.members?.length ? [`Includes: ${[...new Set(l.members)].map(name).join(', ')}`] : []),
        ...rec.map((r) => `• ${fmtB(r.amountB)} — ${r.basis}`),
      ],
      grades: l.derivedNote ? ['derived'] : [...new Set(rec.map((r) => r.grade))],
      sourceUrl: rec.find((r) => r.sourceUrl)?.sourceUrl,
    } : {
      title: `${name(l.from)} → ${nodeName(l.to)}`,
      value: `${fmtB(+l.value.toFixed(1))} ${l.kind === 'firm' ? 'minimum / take-or-pay' : 'up-to / terminable / plan'}`,
      lines: [
        ...(l.members?.length ? [`Includes: ${[...new Set(l.members)].map(name).join(', ')}`] : []),
        ...rec.map((r) => `• ${name(r.supplier)} ${fmtB(r.valueB)} (${r.status}) — ${r.basis}`),
      ],
      grades: [...new Set(rec.map((r) => r.grade))],
      sourceUrl: rec.find((r) => r.sourceUrl)?.sourceUrl,
    };
  };
  const nodeTip = (n, col) => {
    if (col === 1) return { title: name(n.id), lines: [`Equity in (shown): ${fmtB(+g.size.midIn[n.id].toFixed(1))}`, `Compute contracts out: ${g.size.midOut[n.id] ? fmtB(+g.size.midOut[n.id].toFixed(1)) : 'none with $ disclosed'}`, 'Different bases — do not net or add.'] };
    return { title: nodeName(n.id), value: fmtB(+n.value.toFixed(1)), lines: [col === 0 ? 'Closed equity at cost into the four labs shown.' : 'Contract value from OpenAI + Anthropic (minimum + up-to).'] };
  };
  const dim = (l) => hot && !(l.from === hot || l.to === hot);
  return (
    <div className="mln-card">
      <div className="mln-legend mln-legend--inline">
        <span><span className="mln-swatch" style={{ '--c': '#94a3b8', opacity: 0.6 }} aria-hidden="true" />equity $ (closed, at cost)</span>
        <span><span className="mln-swatch" style={{ '--c': '#94a3b8' }} aria-hidden="true" />contract minimum</span>
        <span><span className="mln-swatch mln-swatch--outline" style={{ '--c': '#94a3b8' }} aria-hidden="true" />contract up-to / terminable / plan</span>
        <span className="mln-muted">One $ scale for both stages. Hover or tap a band.</span>
      </div>
      <div className="mln-scroll" tabIndex={0} aria-label="Money flow chart, scrolls horizontally">
        <svg className="mln-sankey" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Two-stage flow: investors to labs (equity), labs to compute suppliers (contracts)">
          <text className="mln-sankey__h" x={X[0] + NODE_W} y={20} textAnchor="end">Investors</text>
          <text className="mln-sankey__h" x={X[1] + NODE_W / 2} y={20} textAnchor="middle">Labs</text>
          <text className="mln-sankey__h" x={X[2]} y={20} textAnchor="start">Compute suppliers</text>
          <text className="mln-sankey__sub" x={(X[0] + X[1]) / 2 + 6} y={38} textAnchor="middle">equity $ in</text>
          <text className="mln-sankey__sub" x={(X[1] + X[2]) / 2 + 6} y={38} textAnchor="middle">contract commitments out</text>
          {g.links.map((l, i) => {
            const x0 = (l.stage === 1 ? X[0] : X[1]) + NODE_W; const x1 = l.stage === 1 ? X[1] : X[2];
            const c = l.stage === 1 ? nodeColor(l.from) : entityColor(l.from);
            const soft = l.stage === 2 && l.kind === 'soft';
            return (
              <path key={i} d={band(x0, l.y0, x1, l.y1, l.h)}
                className={`mln-link${soft ? ' mln-link--soft' : ''}${dim(l) ? ' is-dim' : ''}`}
                fill={c} stroke={soft ? c : 'none'}
                {...tip(linkTip(l))} />
            );
          })}
          {[g.L, g.M, g.R].map((col, ci) => Object.values(col).map((n) => (
            <g key={ci + n.id} onMouseEnter={() => setHot(n.id)} onMouseLeave={() => setHot(null)}>
              <rect x={n.x} y={n.y} width={NODE_W} height={n.h} rx={2} fill={nodeColor(n.id)} className="mln-node" {...tip(nodeTip(n, ci))} />
              {ci === 0 && (
                <text className="mln-sankey__lbl" x={n.x - 8} y={n.y + n.h / 2} dy="0.35em" textAnchor="end">
                  {nodeName(n.id)} <tspan className="mln-sankey__val">{fmtB(+n.value.toFixed(1))}</tspan>
                </text>
              )}
              {ci === 1 && (
                <text className="mln-sankey__lbl mln-sankey__lbl--mid" x={n.x - 8} y={n.y + Math.min(n.h / 2, 14)} dy="0.35em" textAnchor="end">
                  <tspan fontWeight="600">{name(n.id)}</tspan>
                  <tspan x={n.x - 8} dy="1.25em" className="mln-sankey__val">in {fmtB(+g.size.midIn[n.id].toFixed(1))}{g.size.midOut[n.id] ? ` · out ${fmtB(+g.size.midOut[n.id].toFixed(1))}` : ''}</tspan>
                </text>
              )}
              {ci === 2 && (
                <text className="mln-sankey__lbl" x={n.x + NODE_W + 8} y={n.y + n.h / 2} dy="0.35em">
                  {nodeName(n.id)} <tspan className="mln-sankey__val">{fmtB(+n.value.toFixed(1))}</tspan>
                </text>
              )}
            </g>
          )))}
        </svg>
      </div>
      <p className="mln-note">Left: named strategic investors use disclosed closed amounts; “VCs, funds & others” is a derived residual of each lab’s equity-type rounds (approximate, overlaps possible). SpaceX·xAI inflow = xAI’s pre-merger equity plus the SpaceX IPO (parent-level). Right: OpenAI and Anthropic only (the labs with $ contracts); top 8 suppliers, the rest folded into “Other”. Meta and Microsoft are compute buyers too — see section 4. GW-only deals (NVIDIA 10GW LOI, Broadcom 10GW, AMD 6GW…) are not on this $ chart.</p>
    </div>
  );
}
