import { useMemo } from 'react';
import { POWERS, LAYERS, entityColor } from '../data/meta.js';
import { POWER_NOTES } from '../data/stakes.js';
import { sphereFor, name, fmtB, aggAmountText, aggPctText, aggGrades } from '../lib/derive.js';
import { useTip, GradeTag, Swatch, SourceLink } from './ui.jsx';
import { stakeTip } from './StakeMatrix.jsx';
import ComputeBars from './ComputeBars.jsx';

const layerLabel = (id) => LAYERS.find((l) => l.id === id)?.label ?? id;

function StakeRow({ a, max, color, side }) {
  const tip = useTip();
  const amt = aggAmountText(a); const pct = aggPctText(a);
  const hasBar = a.invested + a.conditional + a.marketValue > 0;
  return (
    <div className={`mln-srow mln-srow--${side}`} {...tip(stakeTip(a))} aria-label={`${name(a.investee)}: ${[amt, pct].filter(Boolean).join(', ') || 'held, size undisclosed'}`}>
      <div className="mln-srow__top">
        <span className="mln-srow__name">{name(a.investee)}</span>
        <span className="mln-srow__layer">{layerLabel(a.layer)}</span>
      </div>
      <div className="mln-srow__bar">
        {hasBar ? (
          <span className="mln-srow__track">
            {a.invested > 0 && <span className="mln-seg mln-seg--solid" style={{ width: `${(a.invested / max) * 100}%`, '--c': color }} />}
            {a.marketValue > 0 && <span className="mln-seg mln-seg--hatch mln-hatch" style={{ width: `${(a.marketValue / max) * 100}%`, '--c': color }} />}
            {a.conditional > 0 && <span className="mln-seg mln-seg--outline" style={{ width: `${(a.conditional / max) * 100}%`, '--c': color }} />}
          </span>
        ) : <span className="mln-srow__nobar">no $ disclosed</span>}
      </div>
      <div className="mln-srow__nums">
        {a.invested > 0 && <b>{fmtB(+a.invested.toFixed(2))}</b>}
        {a.marketValue > 0 && <b>{fmtB(a.marketValue)} <small>mkt value</small></b>}
        {a.conditional > 0 && <span className="mln-srow__cond">{a.invested > 0 ? '+ ' : ''}up to {fmtB(a.conditional)}</span>}
        {pct && <span className="mln-srow__pct">{pct}</span>}
        {!amt && !pct && <span className="mln-srow__pct">held</span>}
        {aggGrades(a).map((g) => <GradeTag key={g} grade={g} />)}
      </div>
    </div>
  );
}

export default function SphereExplorer({ power, setPower }) {
  const s = useMemo(() => sphereFor(power), [power]);
  const color = entityColor(power);
  const tip = useTip();
  const notes = POWER_NOTES[power] || [];
  return (
    <div className="mln-card mln-explorer" id="mln-explorer">
      <div className="mln-card__head">
        <h3>Sphere explorer <small>选择一方查看其上下游布局</small></h3>
      </div>
      <div className="mln-chips" role="group" aria-label="Choose a power">
        {POWERS.map((p) => (
          <button key={p} type="button" className={`mln-chip${p === power ? ' is-on' : ''}`} aria-pressed={p === power} onClick={() => setPower(p)}>
            <Swatch color={entityColor(p)} />{name(p)}
          </button>
        ))}
      </div>
      <div className="mln-legend mln-legend--inline">
        <span><Swatch color={color} />closed equity (cost)</span>
        <span><Swatch outlined color={color} />up-to / conditional</span>
        <span><Swatch hatched color={color} />market / fair value</span>
        <span className="mln-muted">Bars share one $ scale within this view · % labels are ownership</span>
      </div>
      <div className="mln-sphere">
        <section className="mln-sphere__col" aria-label="Upstream investees">
          <h4>← Upstream <small>supply side: chips, datacenters, energy</small></h4>
          {s.up.length ? s.up.map((a) => <StakeRow key={a.key} a={a} max={s.max} color={color} side="up" />) : <p className="mln-empty">No upstream stakes disclosed.</p>}
        </section>
        <section className="mln-sphere__hub" style={{ '--c': color }} aria-label={`${name(power)} summary`}>
          <div className="mln-hub__name">{name(power)}</div>
          <dl className="mln-hub__stats">
            <div><dt>Closed equity, at cost</dt><dd>{fmtB(+s.totals.invested.toFixed(1))}</dd></div>
            <div><dt>Up-to / conditional</dt><dd>{fmtB(+s.totals.conditional.toFixed(1))}</dd></div>
            {s.totals.marketValue > 0 && <div><dt>Market / fair value</dt><dd>{fmtB(+s.totals.marketValue.toFixed(1))}</dd></div>}
            <div><dt>Positions</dt><dd>{s.totals.positions}</dd></div>
          </dl>
          <p className="mln-hub__fine">Sums are within one basis only; bases are never added together.</p>
          {s.investedIn.length > 0 && (
            <div className="mln-hub__backers">
              <div className="mln-hub__sub">Backed by</div>
              {s.investedIn.slice(0, 7).map((a) => (
                <span key={a.key} className="mln-backer" {...tip({ ...stakeTip(a) })}>
                  <Swatch color={entityColor(a.investor)} />{name(a.investor)} <b>{aggAmountText(a) || ''}</b> {aggPctText(a) || ''}
                </span>
              ))}
            </div>
          )}
        </section>
        <section className="mln-sphere__col" aria-label="Downstream investees">
          <h4>Downstream → <small>customer side: labs, neoclouds, apps</small></h4>
          {s.down.length ? s.down.map((a) => <StakeRow key={a.key} a={a} max={s.max} color={color} side="down" />) : <p className="mln-empty">No downstream stakes disclosed.</p>}
        </section>
      </div>
      {notes.length > 0 && (
        <ul className="mln-notes">
          {notes.map((n, i) => <li key={i}>{n.text} <GradeTag grade={n.grade} /> <SourceLink url={n.sourceUrl} label={n.sourceLabel} /></li>)}
        </ul>
      )}
      <div className="mln-compute2">
        <div>
          <h4>Buys compute from <small>contract value, multi-year</small></h4>
          <ComputeBars groups={s.buys} by="supplier" />
        </div>
        <div>
          <h4>Sells compute to <small>contract value, multi-year</small></h4>
          <ComputeBars groups={s.sells} by="buyer" />
        </div>
      </div>
    </div>
  );
}
