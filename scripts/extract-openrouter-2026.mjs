import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const figureIds = ['II.1', 'III.1', 'III.4', 'III.5', 'IV.1', 'IV.6', 'IV.10', 'V.1', 'V.2', 'VI.1', 'VI.2'];
const defaultOutput = fileURLToPath(new URL('../src/reports/2026-12-openrouter-state-of-ai/data.json', import.meta.url));
const [input, output = defaultOutput] = process.argv.slice(2);

if (!input) {
  console.error('Usage: node scripts/extract-openrouter-2026.mjs <state-of-ai-2026.json> [output.json]');
  process.exit(1);
}

const report = JSON.parse(await readFile(input, 'utf8'));
const figureById = new Map(report.figures.map(figure => [figure.id, figure]));
const chartById = new Map(report.chart_data.map(chart => [chart.id, chart]));

const figures = Object.fromEntries(figureIds.map(id => {
  // The public figure number and the chart specification ID use different numbering.
  const figure = figureById.get(`fig-${id}`);
  const chart = chartById.get(figure?.chart_id);

  if (!chart || chart.type !== figure.type) {
    throw new Error(`Missing or incompatible chart specification for Fig. ${id}`);
  }

  const spec = Object.fromEntries(Object.entries(chart).filter(([key]) => !/^(?:sec|old|v\d+)$/.test(key)));
  return [id, { label: figure.label, url: figure.url, ...spec }];
}));

const data = {
  title: report.title,
  publisher: report.publisher,
  dataThrough: report.data_through,
  source: report.source,
  urls: report.urls,
  figures,
};

await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(data)}\n`);
