import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Ownership from './Ownership.jsx';
import { diagramRoot, diagramSpecs, withDiagramImages } from './diagram-markup.js';
import manifestSource from '../../../public/research-topics/model-lab-network/diagram-manifest.json?raw';
import research from '../../../public/research-topics/model-lab-network/research.md?raw';
import openaiResearch from '../../../public/research-topics/model-lab-network/openai-research.md?raw';

const manifest = JSON.parse(manifestSource).diagrams;
const diagramAssets = Object.fromEntries(Object.values(diagramSpecs).flat().map(spec => {
  const entry = manifest[spec.id];
  return [diagramRoot + entry.file, { ...spec, ...entry }];
}));

function ResearchImage({ node: _node, ...props }) {
  const [fit, setFit] = useState(false);
  const diagram = diagramAssets[props.src];
  if (!diagram) return <img {...props} />;
  return <span className="model-lab-diagram" lang={diagram.lang}>
    <span className="model-lab-diagram-caption">
      <span>{diagram.title}</span>
      <span className="model-lab-diagram-actions">
        <button type="button" onClick={() => setFit(!fit)} aria-pressed={fit}>
          {diagram.lang === 'en' ? 'Fit to width' : '适应宽度'}
        </button>
        <a href={props.src} aria-label={(diagram.lang === 'en' ? 'Open full-size diagram: ' : '打开原尺寸图表：') + diagram.title}>
          {diagram.lang === 'en' ? 'Open full-size diagram' : '打开原尺寸图表'}
        </a>
      </span>
    </span>
    <span className={`model-lab-diagram-scroll${fit ? ' model-lab-diagram-fit' : ''}`} tabIndex={0} role="region" aria-label={diagram.title}>
      <img {...props} width={diagram.width} height={diagram.height} loading="lazy" decoding="async" />
    </span>
  </span>;
}

const researchComponents = { img: ResearchImage };
const openaiWithDiagrams = withDiagramImages(openaiResearch, 'openai-research.md', manifest);
const anthropicWithDiagrams = withDiagramImages(research, 'research.md', manifest);

export default function ModelLabNetwork() {
  const frame = useRef(null);
  const [height, setHeight] = useState(1600);
  useEffect(() => {
    const resize = (event) => {
      if (event.origin === location.origin && event.source === frame.current?.contentWindow && event.data?.type === 'instap-model-lab-height') {
        const next = Number(event.data.height);
        if (Number.isFinite(next) && next > 0) setHeight(Math.ceil(next) + 12);
      }
    };
    window.addEventListener('message', resize);
    return () => window.removeEventListener('message', resize);
  }, []);
  return <section className="model-lab-report">
    <Ownership />
    <nav className="model-lab-access" aria-label="Report sections and data">
      <a href="#model-lab-network-map">Network &amp; timeline</a>
      <a href="#model-lab-openai-research">OpenAI research · Oct 8, 2026</a>
      <a href="/research-topics/model-lab-network/openai-research.md">OpenAI research Markdown</a>
      <a href="#model-lab-research">Anthropic research · Oct 7, 2026</a>
      <a href="/research-topics/model-lab-network/research.md">Research Markdown</a>
      <a href="/report-text/2026-10-model-lab-network.md">Full page text</a>
      <a href="/data/model-lab-network.json">Network data</a>
    </nav>
    <iframe id="model-lab-network-map" ref={frame} src="/research-topics/model-lab-network/index.html" title="Model Lab Network: capital, compute and global infrastructure" className="model-lab-frame" style={{height}} />
    <article id="model-lab-openai-research" className="model-lab-research">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={researchComponents}>{openaiWithDiagrams}</ReactMarkdown>
    </article>
    <article id="model-lab-research" className="model-lab-research">
      <p className="model-lab-provenance">Research supplied by the author, as of October 7, 2026. Original network evidence is retained. The draft’s unverified SpaceX assessment reflects its own search scope; the existing network includes a separate official Anthropic–SpaceX announcement. Contract amounts and capacity figures use different bases and must not be summed.</p>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={researchComponents}>{anthropicWithDiagrams}</ReactMarkdown>
    </article>
  </section>;
}
