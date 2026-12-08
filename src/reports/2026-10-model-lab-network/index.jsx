import { useCallback, useState } from 'react';
import './styles.css';
import { AS_OF, entityColor } from './data/meta.js';
import { LABS } from './data/labs.js';
import { fmtB } from './lib/derive.js';
import { TipProvider, GradeTag, SectionHead, useTip } from './components/ui.jsx';
import StakeMatrix from './components/StakeMatrix.jsx';
import SphereExplorer from './components/SphereExplorer.jsx';
import FlowSankey from './components/FlowSankey.jsx';
import CapTables, { SmallLabs } from './components/CapTables.jsx';
import ComputeSection from './components/ComputeSection.jsx';
import Methodology from './components/Methodology.jsx';
import Ownership from './Ownership.jsx';

function money(v, cur) { return cur === 'EUR' ? fmtB(v, 'EUR') : fmtB(v); }

function KpiTile({ lab }) {
  const tip = useTip();
  const v = lab.valuation; const alt = lab.valuationAlt;
  const c = entityColor(lab.id);
  return (
    <div className="mln-kpi" style={{ '--c': c === '#7d8ba1' ? '#94a3b8' : c }} {...tip({ title: `${lab.name} — ${v.label}`, value: money(v.valueB, lab.currency), basis: v.basis, grade: v.grade, date: v.date, sourceUrl: v.sourceUrl })}>
      <div className="mln-kpi__lab">{lab.name}</div>
      <div className="mln-kpi__value">{money(v.valueB, lab.currency)}{v.valueUsdB && <small> ≈ {fmtB(v.valueUsdB)}</small>}</div>
      <div className="mln-kpi__label">{v.label}</div>
      <div className="mln-kpi__meta"><GradeTag grade={v.grade} /><span>{v.date}</span></div>
      {alt && <div className="mln-kpi__alt">{money(alt.valueB, lab.currency)} · {alt.label} <GradeTag grade={alt.grade} /></div>}
    </div>
  );
}

export default function ModelLabNetwork() {
  const [power, setPower] = useState('microsoft');
  const pick = useCallback((p) => {
    setPower(p);
    document.getElementById('mln-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);
  return (
    <TipProvider>
      <article className="mln">
        <header className="mln-hero">
          <p className="mln-eyebrow">Model Lab Network · data as of {AS_OF}</p>
          <h1>Model Lab 势力范围与股权结构 <small>Spheres of influence &amp; cap tables</small></h1>
          <p className="mln-lede">Who owns the frontier labs, and what each cloud, chip and capital giant has bought into, upstream and downstream. Every figure is tagged official, reported, estimate or derived, with its source.</p>
          <nav className="mln-toc" aria-label="Sections">
            <a href="#spheres">1 势力范围</a><a href="#flow">2 资本与算力流向</a><a href="#captables">3 股权结构</a><a href="#model-lab-ownership">3b 持股与投票权披露</a><a href="#compute">4 算力采购承诺</a><a href="#method">5 方法与来源</a>
          </nav>
        </header>

        <div className="mln-kpis">
          {LABS.map((l) => <KpiTile key={l.id} lab={l} />)}
        </div>

        <section className="mln-section">
          <SectionHead id="spheres" zh="1 · 势力范围" en="Spheres of influence"
            lede="Equity stakes, warrants and investment commitments held by eleven powers. Closed cash at cost is shown separately from up-to or conditional amounts and from market values." />
          <StakeMatrix onPick={pick} />
          <SphereExplorer power={power} setPower={setPower} />
        </section>

        <section className="mln-section">
          <SectionHead id="flow" zh="2 · 资本与算力流向" en="Money flow: equity in, compute contracts out"
            lede="Investors put equity into the labs (left). Labs commit far larger, multi-year sums to compute suppliers (right). The two stages have different bases: equity at cost vs contract value." />
          <FlowSankey />
        </section>

        <section className="mln-section">
          <SectionHead id="captables" zh="3 · 股权结构" en="Cap tables"
            lede="Who owns each lab and what that stake is worth at the latest valuation. Hatched = estimate or residual; dashed tail = uncertainty range." />
          <CapTables />
          <h3 className="mln-h3">Other labs <small>其他实验室 · no meaningful public cap table</small></h3>
          <SmallLabs />
          <h3 className="mln-h3">Filing-level ownership &amp; voting disclosures <small>逐份文件的持股与投票权披露 · each table keeps its own date and share base</small></h3>
          <Ownership />
        </section>

        <section className="mln-section">
          <SectionHead id="compute" zh="4 · 算力采购承诺" en="Compute purchase commitments"
            lede="Multi-year contract value by supplier. Minimums and up-to ceilings are drawn differently. Deals disclosed only in gigawatts appear as GW chips, never converted to dollars." />
          <ComputeSection />
        </section>

        <section className="mln-section">
          <SectionHead id="method" zh="5 · 方法与来源" en="Methodology & sources" />
          <Methodology />
        </section>
      </article>
    </TipProvider>
  );
}
