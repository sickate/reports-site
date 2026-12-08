import { useMemo } from 'react';
import { entityColor } from '../data/meta.js';
import { matrixModel, name, aggAmountText, aggPctText, aggGrades, seqBin, SEQ_BINS, fmtB, fmtPct, fmtRange } from '../lib/derive.js';
import { useTip, Swatch } from './ui.jsx';

const KIND = { invested: 'closed, at cost', conditional: 'up-to / conditional', marketValue: 'market / fair value (not cost)' };

export function stakeTip(a) {
  const lines = a.records.map((r) => {
    const amt = r.amountB != null ? `${fmtB(r.amountB)} ${KIND[r.amountKind]}` : null;
    const pct = r.pct != null ? `${r.conditional ? 'up to ' : ''}${fmtPct(r.pct)}` : r.pctLow != null ? fmtRange(r.pctLow, r.pctHigh) : null;
    const head = [amt, pct, r.instrument].filter(Boolean).join(' · ');
    return `• ${head} (${r.date}) — ${r.basis}`;
  });
  return {
    title: `${name(a.investor)} → ${name(a.investee)}`,
    value: [aggAmountText(a), aggPctText(a)].filter(Boolean).join(' · ') || 'position held, size undisclosed',
    lines,
    grades: aggGrades(a),
    sourceUrl: a.records.find((r) => r.sourceUrl)?.sourceUrl,
    sourceLabel: a.records.find((r) => r.sourceLabel)?.sourceLabel,
  };
}

export function cellStyle(a) {
  if (a.invested > 0) {
    const b = seqBin(a.invested);
    return { className: 'mln-cell mln-cell--fill', style: { background: b.color, color: b.ink } };
  }
  const dashed = a.conditional > 0 || a.condPct;
  return { className: `mln-cell mln-cell--outline${dashed ? ' mln-cell--dashed' : ''}` };
}

export default function StakeMatrix({ onPick }) {
  const m = useMemo(() => matrixModel(), []);
  const tip = useTip();
  return (
    <div className="mln-card">
      <div className="mln-card__head">
        <h3>Stake matrix <small>投资矩阵 · rows invest in columns</small></h3>
        <div className="mln-legend">
          {SEQ_BINS.map((b) => <span key={b.label}><Swatch color={b.color} />{b.label}</span>)}
          <span><Swatch outlined color="var(--mln-ink-2)" />% / held only</span>
          <span><span className="mln-swatch mln-swatch--dashed" aria-hidden="true" />up-to / conditional</span>
        </div>
      </div>
      <p className="mln-note">Fill = closed equity $ at cost. Second line = ownership %. “mv” = 13F market value, “≤” = up-to or conditional. Tap a power name to open it in the explorer below.</p>
      <div className="mln-scroll" tabIndex={0} aria-label="Stake matrix, scrolls horizontally">
        <table className="mln-matrix">
          <thead>
            <tr>
              <th className="mln-matrix__corner" rowSpan={2}>Power ↓ · investee →</th>
              {m.cols.map((c) => <th key={c.layer.id} colSpan={c.ids.length} className="mln-matrix__layer">{c.layer.label}</th>)}
            </tr>
            <tr>
              {m.cols.flatMap((c) => c.ids.map((id, i) => (
                <th key={id} className={`mln-matrix__col${i === 0 ? ' mln-matrix__col--first' : ''}`} scope="col">{name(id)}</th>
              )))}
            </tr>
          </thead>
          <tbody>
            {m.rows.map((p) => (
              <tr key={p}>
                <th scope="row" className="mln-matrix__row">
                  <button type="button" onClick={() => onPick?.(p)}><Swatch color={entityColor(p)} />{name(p)}</button>
                </th>
                {m.cols.flatMap((c) => c.ids.map((id, i) => {
                  const a = m.cell(p, id);
                  const first = i === 0 ? ' mln-matrix__td--first' : '';
                  if (!a) return <td key={id} className={`mln-matrix__td${first}`}><span className="mln-cell mln-cell--empty" aria-hidden="true" /></td>;
                  const amt = aggAmountText(a); const pct = aggPctText(a);
                  const st = cellStyle(a);
                  return (
                    <td key={id} className={`mln-matrix__td${first}`}>
                      <span {...st} {...tip(stakeTip(a))} aria-label={`${name(p)} in ${name(id)}: ${[amt, pct].filter(Boolean).join(', ') || 'held'}`}>
                        <b>{amt || (pct ? '' : 'held')}</b>
                        {pct && <em>{pct}</em>}
                        {a.invested > 0 && a.conditional > 0 && <i>+≤{fmtB(a.conditional)}</i>}
                      </span>
                    </td>
                  );
                }))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
