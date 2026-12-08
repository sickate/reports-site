// Curated, hand-readable data for the Model Lab "sphere of influence" report.
// Every figure carries: grade, basis (what the number measures), date, sourceUrl
// (or sourceLabel when the citation has no public URL).
//
// Grades
//   official  – company filing / company announcement (10-Q, 424B4, 13F, press release)
//   reported  – credible press reporting (Bloomberg, Reuters, CNBC, The Information …)
//   estimate  – our estimate from partial data, or aggregator-only sourcing
//   derived   – arithmetic on other figures (residuals, $/share × shares, …)

export const AS_OF = '2026-12-08';

export const GRADES = {
  official: { label: 'official', long: 'Official — company filing or announcement' },
  reported: { label: 'reported', long: 'Reported — credible press, not confirmed by the company' },
  estimate: { label: 'est.', long: 'Estimate — partial data or aggregator-only sourcing' },
  derived: { label: 'derived', long: 'Derived — arithmetic on other figures (residuals, price × shares)' },
};

// EUR→USD used only where a USD figure is needed to place Mistral on a $ axis.
// Implied by the Series D reporting (€21B ≈ $24B).
export const EUR_USD = { rate: 1.14, grade: 'derived', basis: '€21B ≈ $24B as reported for Mistral Series D (2026-09-08)' };

// Fixed categorical order (dark-mode steps). Color follows the entity everywhere.
export const PALETTE = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#0ca30c', '#9085e9', '#e66767'];
export const NEUTRAL = '#7d8ba1';

// Layers used to group investees.
export const LAYERS = [
  { id: 'lab', label: 'Model labs', zh: '模型实验室' },
  { id: 'dc', label: 'Neocloud & datacenter', zh: '新云与数据中心' },
  { id: 'chip', label: 'Chips & memory', zh: '芯片与存储' },
  { id: 'energy', label: 'Energy', zh: '能源' },
  { id: 'app', label: 'Apps / other', zh: '应用与其他' },
];

// Entities. `color` is set only for the eight entities that recur across sections;
// everything else draws in a neutral tone and is identified by its label.
export const ENTITIES = {
  microsoft: { name: 'Microsoft', color: PALETTE[0], layer: 'power' },
  amazon: { name: 'Amazon', color: PALETTE[1], layer: 'power' },
  google: { name: 'Google', long: 'Google (Alphabet)', color: PALETTE[2], layer: 'power' },
  softbank: { name: 'SoftBank', color: PALETTE[3], layer: 'power' },
  anthropic: { name: 'Anthropic', color: PALETTE[4], layer: 'lab' },
  nvidia: { name: 'NVIDIA', color: PALETTE[5], layer: 'power' },
  openai: { name: 'OpenAI', color: PALETTE[6], layer: 'lab' },
  spacex: { name: 'SpaceX·xAI', long: 'SpaceX (incl. xAI)', color: PALETTE[7], layer: 'lab' },
  amd: { name: 'AMD', layer: 'chip' },
  broadcom: { name: 'Broadcom', layer: 'chip' },
  meta: { name: 'Meta', layer: 'power' },
  oracle: { name: 'Oracle', layer: 'dc' },
  // labs
  mistral: { name: 'Mistral', layer: 'lab' },
  ssi: { name: 'SSI', long: 'Safe Superintelligence', layer: 'lab' },
  tml: { name: 'Thinking Machines', layer: 'lab' },
  reflection: { name: 'Reflection AI', layer: 'lab' },
  // neocloud & datacenter
  coreweave: { name: 'CoreWeave', layer: 'dc' },
  nebius: { name: 'Nebius', layer: 'dc' },
  nscale: { name: 'Nscale', layer: 'dc' },
  lambda: { name: 'Lambda', layer: 'dc' },
  crusoe: { name: 'Crusoe', layer: 'dc' },
  stargate: { name: 'Stargate LLC', layer: 'dc' },
  terawulf: { name: 'TeraWulf', layer: 'dc' },
  cipher: { name: 'Cipher Mining', layer: 'dc' },
  akamai: { name: 'Akamai', layer: 'dc' },
  'undisclosed-dc': { name: 'Unnamed DC developer', layer: 'dc' },
  fluidstack: { name: 'Fluidstack', layer: 'dc' },
  iren: { name: 'IREN', layer: 'dc' },
  // chips & memory
  intel: { name: 'Intel', layer: 'chip' },
  cerebras: { name: 'Cerebras', layer: 'chip' },
  ampere: { name: 'Ampere', layer: 'chip' },
  micron: { name: 'Micron', layer: 'chip' },
  tsmc: { name: 'TSMC', layer: 'chip' },
  asml: { name: 'ASML', layer: 'chip' },
  samsung: { name: 'Samsung', layer: 'chip' },
  // energy
  'sb-energy': { name: 'SB Energy', layer: 'energy' },
  // apps / other
  'scale-ai': { name: 'Scale AI', layer: 'app' },
  g42: { name: 'G42', layer: 'app' },
  nokia: { name: 'Nokia', layer: 'app' },
  synopsys: { name: 'Synopsys', layer: 'app' },
  mgx: { name: 'MGX', layer: 'app' },
  // compute products owned by a power (colour follows the owner)
  azure: { name: 'Microsoft Azure', owner: 'microsoft', layer: 'dc' },
  aws: { name: 'AWS', owner: 'amazon', layer: 'dc' },
  'google-cloud': { name: 'Google Cloud', owner: 'google', layer: 'dc' },
  'spacex-ai': { name: 'SpaceX AI (ex-xAI)', owner: 'spacex', layer: 'dc' },
};

// The eleven "powers" shown as rows in the stake matrix / chips in the explorer.
export const POWERS = ['microsoft', 'amazon', 'google', 'nvidia', 'softbank', 'amd', 'broadcom', 'meta', 'oracle', 'openai', 'anthropic'];

export const entityName = (id) => ENTITIES[id]?.name ?? id;
export const entityColor = (id) => {
  const e = ENTITIES[id];
  if (!e) return NEUTRAL;
  if (e.color) return e.color;
  if (e.owner) return ENTITIES[e.owner]?.color ?? NEUTRAL;
  return NEUTRAL;
};
export const entityOwner = (id) => ENTITIES[id]?.owner ?? id;
