import { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, LineChart, Line } from 'recharts';
import { LABS, SMALL_LABS } from '../data/labs.js';
import { entityColor, EUR_USD } from '../data/meta.js';
import { capTableModel, segPctText, rowPctText, rowImplied, fmtB } from '../lib/derive.js';
import { useTip, GradeTag, SourceLink, Swatch } from './ui.jsx';

const TONES = ['#475569', '#64748b', '#94a3b8'];
const INK = '#94a3b8'; const GRID = '#334155';

const segColor = (s) => (s.residual ? '#3b4658' : s.entity && entityColor(s.entity) !== '#7d8ba1' ? entityColor(s.entity) : TONES[s.tone ?? 1]);
function inkFor(hex) {
  const n = parseInt(hex.slice(1), 16); const r = (n >> 16) & 255; const g = (n >> 8) & 255; const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#0b1220' : '#f8fafc';
}
const isEst = (s) => s.rows.some((r) => r.grade === 'estimate');

function money(v, cur) {
  if (v == null) return '—';
  return cur === 'EUR' ? `${fmtB(v, 'EUR')} (~${fmtB(v * EUR_USD.rate)})` : fmtB(v);
}
const moneyRange = (r, cur) => (r ? (Math.abs(r[1] - r[0]) > 0.05 ? `${money(r[0], cur)}–${money(r[1], cur)}` : money(r[0], cur)) : '—');

function StackedBar({ rows, barGroups, labName }) {
  const segs = useMemo(() => capTableModel(rows, barGroups), [rows, barGroups]);
  const tip = useTip();
  return (
    <>
      <div className="mln-stack" role="img" aria-label={`${labName} ownership: ${segs.map((s) => `${s.label} ${segPctText(s)}`).join('; ')}`}>
        {segs.map((s) => {
          const c = segColor(s); const est = isEst(s);
          const t = { title: s.label, value: segPctText(s) + (est ? ' (estimate)' : ''), basis: s.rows.map((r) => r.basis).join(' '), grades: [...new Set(s.rows.map((r) => r.grade))], date: s.rows[0].date, sourceUrl: s.rows[0].sourceUrl, sourceLabel: s.rows[0].sourceLabel };
          return [
            <span key={s.key} className={`mln-stack__seg${est || s.residual ? ' mln-hatch' : ''}${s.residual ? ' mln-stack__seg--res' : ''}${s.width < 12 ? ' mln-stack__seg--sm' : ''}`}
              style={{ flexGrow: s.width, '--c': c, color: inkFor(c) }} {...tip(t)}>
              {s.width >= 7 && <span className="mln-stack__lbl">{segPctText(s)}{est ? ' est.' : ''}</span>}
            </span>,
            s.ext > 0 && <span key={s.key + '-ext'} className="mln-stack__ext" style={{ flexGrow: s.ext, '--c': c }} {...tip({ ...t, title: `${s.label} — uncertainty range`, value: segPctText(s) })} />,
          ];
        })}
      </div>
      <div className="mln-legend mln-legend--stack">
        {segs.map((s) => <span key={s.key}><Swatch color={segColor(s)} hatched={isEst(s) || s.residual} />{s.label}</span>)}
        <span className="mln-muted"><Swatch hatched color="#94a3b8" />hatched = estimate / residual</span>
      </div>
    </>
  );
}

function CapTable({ rows, valuationB, valuationLabel, cur }) {
  return (
    <div className="mln-scroll">
      <table className="mln-table mln-table--cap">
        <thead>
          <tr><th>Holder</th><th className="num">Stake</th><th className="num">Implied @ {valuationLabel}</th><th>Grade</th><th>Basis &amp; source</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.holder} className={r.notDrawn ? 'is-muted' : ''}>
              <td className="mln-table__holder">{r.holder}{r.notDrawn && <small> (not drawn)</small>}</td>
              <td className="num mln-cap__pct">{rowPctText(r)}</td>
              <td className="num mln-cap__val">{moneyRange(rowImplied(r, valuationB), cur)}</td>
              <td className="mln-cap__grade"><GradeTag grade={r.grade} /></td>
              <td className="mln-table__basis">{r.basis} {(r.sourceUrl || r.sourceLabel) && <SourceLink url={r.sourceUrl} label={r.sourceLabel} />} <span className="mln-muted">{r.date}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RoundTip({ active, payload, cur }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="mln-tip mln-tip--static">
      <div className="mln-tip__title">{r.name}</div>
      <div className="mln-tip__value">{[r.amount != null && `Raised ${money(r.amount, cur)}`, r.post != null && `Post ${money(r.post, cur)}`, r.pre != null && `Pre ${money(r.pre, cur)}`].filter(Boolean).join(' · ')}</div>
      <div className="mln-tip__line">Type: {r.kind}</div>
      {r.note && <div className="mln-tip__basis">{r.note}</div>}
      <div className="mln-tip__meta"><GradeTag grade={r.grade} /><span>{r.date}</span></div>
    </div>
  );
}

function Funding({ lab }) {
  const color = entityColor(lab.id) === '#7d8ba1' ? '#94a3b8' : entityColor(lab.id);
  const cur = lab.currency;
  const amounts = lab.rounds.filter((r) => r.amount != null);
  const posts = lab.rounds.filter((r) => r.post != null && r.kind !== 'in-progress');
  const sym = cur === 'EUR' ? '€' : '$';
  const tickB = (v) => (v >= 1000 ? `${sym}${v / 1000}T` : `${sym}${v}B`);
  const pv = posts.map((r) => r.post);
  const lo = Math.min(...pv) / 1.6; const hi = Math.max(...pv) * 1.6;
  const logTicks = [0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25, 50, 100, 250, 500, 1000, 2500].filter((t) => t >= lo && t <= hi);
  return (
    <div className="mln-funding">
      <div>
        <h4>Amount per round <small>{cur === 'EUR' ? '€B' : '$B'} · solid = primary equity, outlined = convertible / commitment / secondary</small></h4>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={amounts} margin={{ top: 8, right: 8, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={0.5} />
            <XAxis dataKey="short" tick={{ fill: INK, fontSize: 11 }} interval={0} angle={-35} textAnchor="end" height={52} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis tick={{ fill: INK, fontSize: 11 }} tickFormatter={tickB} width={52} axisLine={false} tickLine={false} />
            <Tooltip content={<RoundTip cur={cur} />} cursor={{ fill: 'rgba(148,163,184,0.08)' }} />
            <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
              {amounts.map((r) => {
                const solid = r.kind === 'primary' || r.kind === 'ipo';
                return <Cell key={r.date + r.short} fill={solid ? color : 'transparent'} stroke={color} strokeWidth={solid ? 0 : 1.5} strokeDasharray={r.grade === 'estimate' ? '3 2' : undefined} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div>
        <h4>Post-money valuation <small>{cur === 'EUR' ? '€B' : '$B'}, log scale · priced rounds only</small></h4>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={posts} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRID} strokeWidth={0.5} />
            <XAxis dataKey="short" tick={{ fill: INK, fontSize: 11 }} interval={0} angle={-35} textAnchor="end" height={52} tickLine={false} axisLine={{ stroke: GRID }} />
            <YAxis scale="log" domain={[lo, hi]} ticks={logTicks} allowDataOverflow tick={{ fill: INK, fontSize: 11 }} tickFormatter={tickB} width={56} axisLine={false} tickLine={false} />
            <Tooltip content={<RoundTip cur={cur} />} cursor={{ stroke: GRID }} />
            <Line type="linear" dataKey="post" stroke={color} strokeWidth={2} dot={{ r: 4, fill: color, stroke: '#0f172a', strokeWidth: 2 }} activeDot={{ r: 6 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className="mln-rounds">
        <summary>All rounds as a table</summary>
        <div className="mln-scroll">
          <table className="mln-table">
            <thead><tr><th>Date</th><th>Round</th><th className="num">Amount</th><th className="num">Post-money</th><th>Grade</th><th>Note</th></tr></thead>
            <tbody>
              {lab.rounds.map((r) => (
                <tr key={r.date + r.name}>
                  <td>{r.date}</td><td>{r.name}</td><td className="num">{money(r.amount, cur)}</td>
                  <td className="num">{r.post != null ? money(r.post, cur) : r.pre != null ? `pre ${money(r.pre, cur)}` : '—'}</td>
                  <td><GradeTag grade={r.grade} /></td>
                  <td className="mln-table__basis">{r.note} <SourceLink url={r.sourceUrl} label={r.sourceLabel} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export default function CapTables() {
  const [tab, setTab] = useState(LABS[0].id);
  const lab = LABS.find((l) => l.id === tab);
  return (
    <div className="mln-card">
      <div className="mln-tabs" role="tablist" aria-label="Lab">
        {LABS.map((l) => (
          <button key={l.id} role="tab" type="button" aria-selected={l.id === tab} className={`mln-tab${l.id === tab ? ' is-on' : ''}`} onClick={() => setTab(l.id)}>
            <Swatch color={entityColor(l.id) === '#7d8ba1' ? '#94a3b8' : entityColor(l.id)} />{l.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="mln-captab">
        <div className="mln-captab__head">
          <div>
            <div className="mln-captab__name">{lab.name} <small>{lab.legalName}</small></div>
            <div className="mln-muted">{lab.status}</div>
          </div>
          <div className="mln-captab__val">
            <b>{money(lab.valuation.valueB, lab.currency)}</b> <span>{lab.valuation.label}</span> <GradeTag grade={lab.valuation.grade} /> <span className="mln-muted">{lab.valuation.date}</span>
          </div>
        </div>
        {lab.id === 'spacex' && <h4 className="mln-layer-h">Layer 1 · xAI owners</h4>}
        <StackedBar rows={lab.capTable} barGroups={lab.barGroups} labName={lab.name} />
        <CapTable rows={lab.capTable} valuationB={lab.capTableValuationB} valuationLabel={lab.capTableValuationLabel} cur={lab.currency} />
        {lab.parent && (
          <>
            <h4 className="mln-layer-h">Layer 2 · {lab.parent.name}</h4>
            <StackedBar rows={lab.parent.capTable} labName="SpaceX" />
            <CapTable rows={lab.parent.capTable} valuationB={lab.parent.valuationB} valuationLabel={lab.parent.valuationLabel} cur="USD" />
          </>
        )}
        <p className="mln-note">{lab.capTableNote}</p>
        <div className="mln-gov">
          <h4>Governance &amp; control <small>治理</small></h4>
          <ul>{lab.governance.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
        <Funding lab={lab} />
      </div>
    </div>
  );
}

export function SmallLabs() {
  return (
    <div className="mln-smalllabs">
      {SMALL_LABS.map((c) => (
        <div key={c.id} className="mln-mini">
          <div className="mln-mini__name">{c.name}</div>
          <div className="mln-mini__head">{c.headline} <GradeTag grade={c.grade} /></div>
          <ul>{c.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          <div className="mln-mini__src"><SourceLink url={c.sourceUrl} /> <span className="mln-muted">{c.date}</span></div>
        </div>
      ))}
    </div>
  );
}

