import { entityColor } from '../data/meta.js';
import { fmtB, name } from '../lib/derive.js';
import { useTip, GradeTag } from './ui.jsx';

const KIND_LABEL = { minimum: 'minimum / take-or-pay', 'up-to': 'up-to / terminable / contingent', expected: 'expected, no fixed $', plan: 'capex programme', talks: 'talks only (unsigned)' };

export function computeTip(c, counterpartyKey) {
  return {
    title: `${name(c.buyer)} → ${name(c.supplier)}`,
    value: [c.valueB != null ? `${fmtB(c.valueB)} · ${KIND_LABEL[c.valueKind]}` : null, c.gw != null ? `${c.gw}${c.gwHigh ? `–${c.gwHigh}` : ''} GW` : null].filter(Boolean).join(' · '),
    lines: [`Status: ${c.status}${c.term ? ` · term ${c.term}` : ''}`, c.alt].filter(Boolean),
    basis: c.basis, grade: c.grade, date: c.date, sourceUrl: c.sourceUrl, sourceLabel: c.sourceLabel, counterpartyKey,
  };
}

// Horizontal bars per counterparty: solid = minimum, outlined = up-to/expected/plan, dashed = talks.
export default function ComputeBars({ groups, by, scaleMax }) {
  const tip = useTip();
  const max = scaleMax ?? groups.max;
  const other = by === 'supplier' ? 'supplier' : 'buyer';
  if (!groups.dollars.length && !groups.gwOnly.length) return <p className="mln-empty">None disclosed.</p>;
  return (
    <div className="mln-cbars">
      {groups.dollars.map((g) => {
        const color = entityColor(g.id);
        const total = g.firm + g.soft + g.talks;
        const grades = [...new Set(g.rows.map((r) => r.grade))];
        return (
          <div className="mln-cbar" key={g.id}>
            <div className="mln-cbar__label">
              <span className="mln-cbar__name">{name(g.id)}</span>
              <span className="mln-cbar__val">{fmtB(+total.toFixed(1))}</span>
              {g.gw.length > 0 && <span className="mln-gwtag">{g.gw.map((r) => `${r.gw}GW`).join(' + ')}</span>}
              <span className="mln-cbar__tags">
                {[...new Set(g.rows.map((r) => r.status))].map((s) => <span key={s} className="mln-status">{s}</span>)}
                {grades.map((gr) => <GradeTag key={gr} grade={gr} />)}
              </span>
            </div>
            <div className="mln-cbar__track">
              {g.rows.filter((r) => r.valueB != null).sort((a, b) => order(a) - order(b)).map((r) => (
                <span key={r.id}
                  className={`mln-seg mln-seg--${r.valueKind === 'minimum' ? 'solid' : r.valueKind === 'talks' ? 'dashed' : 'outline'}`}
                  style={{ width: `${(r.valueB / max) * 100}%`, '--c': color }}
                  {...tip(computeTip(r, other))}
                  aria-label={`${name(r.buyer)} to ${name(r.supplier)} ${fmtB(r.valueB)} ${r.status}`} />
              ))}
            </div>
          </div>
        );
      })}
      {groups.gwOnly.length > 0 && (
        <div className="mln-gwrow">
          <span className="mln-gwrow__label">GW-only (no $ disclosed):</span>
          {groups.gwOnly.flatMap((g) => g.rows.map((r) => (
            <span key={r.id} className="mln-gwchip" style={{ '--c': entityColor(g.id) }} {...tip(computeTip(r, other))}>
              <b>{name(g.id)}</b> {r.gw}{r.gwHigh ? `–${r.gwHigh}` : ''} GW <small>{r.status}</small>
            </span>
          )))}
        </div>
      )}
    </div>
  );
}
const order = (r) => ({ minimum: 0, expected: 1, plan: 1, 'up-to': 2, talks: 3 }[r.valueKind] ?? 4);
