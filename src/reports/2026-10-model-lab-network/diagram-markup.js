export const diagramRoot = '/research-topics/model-lab-network/diagrams/';

export const diagramSpecs = {
  'openai-research.md': [
    { id: 'openai-partner-network', title: 'OpenAI partner network: capital, compute, physical infrastructure and enterprise distribution', lang: 'en' },
    { id: 'openai-network-timeline', title: 'OpenAI external-network timeline from 2019 to 2026', lang: 'en' },
    { id: 'openai-resource-portfolio', title: 'OpenAI model and product demand mapped to eight categories of suppliers and capabilities', lang: 'en' },
    { id: 'openai-anthropic-infrastructure', title: 'OpenAI and Anthropic: reported and unverified infrastructure connections', lang: 'en' },
  ],
  'research.md': [
    { id: 'anthropic-partner-network', title: 'Anthropic 伙伴网络：资本、芯片与云算力、数据中心与电力资产', lang: 'zh-CN' },
  ],
};

// Replace only document-level Mermaid fences, leaving the downloadable authored sources untouched.
const mermaidFences = () => /^ {0,3}```mermaid[ \t]*\r?\n([\s\S]*?)^ {0,3}```[ \t]*(?=\r?$)/gm;
export const readMermaidSources = (markdown) => [...markdown.matchAll(mermaidFences())].map(match => match[1].replace(/\r\n/g, '\n').trim());

export function withDiagramImages(markdown, filename, manifest) {
  let index = 0;
  return markdown.replace(mermaidFences(), () => {
    const spec = diagramSpecs[filename][index++];
    const entry = manifest[spec.id];
    return `![${spec.title}](${diagramRoot}${entry.file})`;
  });
}
