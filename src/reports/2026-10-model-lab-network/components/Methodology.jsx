import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import research from '../../../../public/research-topics/model-lab-network/research.md?raw';
import openaiResearch from '../../../../public/research-topics/model-lab-network/openai-research.md?raw';
import { GRADES, AS_OF } from '../data/meta.js';
import { CAVEATS, collectSources } from '../data/sources.js';
import { GradeTag } from './ui.jsx';

const pathOf = (url) => { try { return decodeURI(new URL(url).pathname).slice(0, 90); } catch { return ''; } };

export default function Methodology() {
  const sources = useMemo(() => collectSources(), []);
  const [open, setOpen] = useState(false);
  return (
    <div className="mln-card mln-method">
      <h4>Evidence grades <small>证据等级</small></h4>
      <ul className="mln-grades">
        {Object.entries(GRADES).map(([k, g]) => <li key={k}><GradeTag grade={k} /> {g.long}</li>)}
      </ul>
      <h4>Caveats <small>注意事项</small></h4>
      <ul className="mln-caveats">{CAVEATS.map((c) => <li key={c}>{c}</li>)}</ul>
      <h4>Sources <small>{sources.length} cited · data as of {AS_OF}</small></h4>
      <ol className="mln-sources">
        {sources.map((s) => (
          <li key={s.url || s.label}>
            {s.url ? <a href={s.url} target="_blank" rel="noreferrer noopener">{s.host}</a> : <span>{s.label}</span>}
            {s.url && <span className="mln-sources__path">{pathOf(s.url)}</span>}
            <span className="mln-muted"> · {s.dates.join(', ')} · {s.uses.length} figure{s.uses.length > 1 ? 's' : ''}</span>
          </li>
        ))}
      </ol>
      <p className="mln-note">Machine-readable: <a href="/data/model-lab-network.json">/data/model-lab-network.json</a> (legacy network: 119 entities, relations, sites) · <a href="/report-text/2026-10-model-lab-network.md">/report-text/2026-10-model-lab-network.md</a> (full text incl. this page’s curated data) · research notes as Markdown: <a href="/research-topics/model-lab-network/openai-research.md">OpenAI</a>, <a href="/research-topics/model-lab-network/research.md">Anthropic</a>.</p>
      <details className="mln-appendix" onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary>Research appendix — original OpenAI (Oct 8, 2026) and Anthropic (Oct 7, 2026) research notes</summary>
        <p className="model-lab-provenance">Research supplied by the author in October 2026, retained verbatim. Some figures have since been superseded by the curated data above (e.g. Anthropic’s IPO and 424B4). Contract amounts and capacity figures use different bases and must not be summed.</p>
        {open && (
          <>
            <article id="model-lab-openai-research" className="model-lab-research">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{openaiResearch}</ReactMarkdown>
            </article>
            <article id="model-lab-research" className="model-lab-research">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{research}</ReactMarkdown>
            </article>
          </>
        )}
      </details>
    </div>
  );
}
