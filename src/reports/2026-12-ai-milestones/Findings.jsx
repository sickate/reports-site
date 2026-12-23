import { findings } from "./findingsText.js";

/** Four headline findings; every number comes from insights(). */
export default function Findings({ insights }) {
  const cards = findings(insights);
  return (
    <section className="aim-findings" aria-label="核心结论">
      {cards.map((c) => (
        <article key={c.key} className="aim-finding" data-finding={c.key}>
          <small>{c.label}</small>
          <div className="aim-finding-value">
            <strong>{c.value}</strong>
            {c.unit && <span>{c.unit}</span>}
          </div>
          {c.delta && <div className="aim-finding-delta">{c.delta}</div>}
          <p>{c.text}</p>
          {c.caveat && <p className="aim-finding-caveat">{c.caveat}</p>}
          <small className="aim-finding-source">{c.source}</small>
        </article>
      ))}
    </section>
  );
}
