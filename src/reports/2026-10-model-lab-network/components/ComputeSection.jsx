import { useMemo } from 'react';
import { COMPUTE, COMPUTE_BUYERS, COMPUTE_TOTAL_NOTES } from '../data/compute.js';
import { entityColor } from '../data/meta.js';
import { groupCompute, name } from '../lib/derive.js';
import ComputeBars from './ComputeBars.jsx';
import { GradeTag, SourceLink, Swatch } from './ui.jsx';

export default function ComputeSection() {
  const groups = useMemo(() => COMPUTE_BUYERS.map((b) => ({ buyer: b, g: groupCompute(COMPUTE.filter((c) => c.buyer === b), 'supplier') })), []);
  const max = Math.max(...groups.map((x) => x.g.max));
  return (
    <div className="mln-card">
      <div className="mln-legend mln-legend--inline">
        <span><Swatch color="#94a3b8" />minimum / take-or-pay</span>
        <span><Swatch outlined color="#94a3b8" />up-to · terminable · expected · capex plan</span>
        <span><span className="mln-swatch mln-swatch--dashed" aria-hidden="true" />talks only</span>
        <span className="mln-muted">Bar colour = supplier’s owner (Azure = Microsoft, AWS = Amazon …). One $ scale across all four buyers.</span>
      </div>
      <div className="mln-buyers">
        {groups.map(({ buyer, g }) => {
          const n = COMPUTE_TOTAL_NOTES[buyer];
          return (
            <section key={buyer} className="mln-buyer">
              <h4><Swatch color={entityColor(buyer)} />{name(buyer)} <small>buys from</small></h4>
              <ComputeBars groups={g} by="supplier" scaleMax={max} />
              {n && <p className="mln-note">{n.text} <GradeTag grade={n.grade} /> {(n.sourceUrl || n.sourceLabel) && <SourceLink url={n.sourceUrl} label={n.sourceLabel} />}</p>}
            </section>
          );
        })}
      </div>
    </div>
  );
}
