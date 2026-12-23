// One organisation, one vendor group. Sources spell the same lab differently (team names,
// "Org, Partner" credit lists, old brand names); every grouping, color and legend uses this.
const aliases = new Map(
  [
    ['Google DeepMind', 'google', 'google deepmind', 'google deepmind,google', 'google,google deepmind', 'google research'],
    ['Mistral AI', 'mistral', 'mistral ai', 'mistral ai,nvidia'],
    ['Microsoft', 'microsoft', 'microsoft research', 'microsoft research / partners'],
    ['Meta', 'meta', 'meta ai', 'meta fair'],
    ['Moonshot AI', 'moonshot', 'moonshot ai'],
    ['Z.ai', 'z.ai', 'z.ai (zhipu ai)', 'zhipu ai', 'zhipu', 'z.ai (zhipu ai),tsinghua university'],
    ['NVIDIA', 'nvidia', 'nvidia research'],
    ['Alibaba', 'alibaba', 'alibaba qwen', 'alibaba damo academy', 'alibaba cloud', 'qwen'],
    ['Huawei', 'huawei', 'huawei cri eai team', 'huawei noah eai team', 'huawei technologies co.,ltd.'],
    ['Xiaomi', 'xiaomi', 'xiaomi robotics'],
    ['DeepSeek', 'deepseek', 'deepseek,peking university'],
    ['Thinking Machines Lab', 'thinking machines', 'thinking machines lab'],
    ['POSTECH', 'postech'],
    ['StarVLA', 'starvla', 'starvla community'],
    ['Hugging Face', 'hugging face', 'hugging face,servicenow,nvidia,bigcode'],
    ['Prime Intellect', 'prime intellect,hugging face,arcee ai'],
  ].flatMap(([name, ...variants]) => variants.map((variant) => [variant, name])),
)

const key = (vendor) =>
  vendor.normalize('NFKC').trim().toLowerCase().replace(/\s*,\s*/g, ',').replace(/\s+/g, ' ')

export function canonicalVendor(raw) {
  const vendor = (raw ?? '').normalize('NFKC').trim().replace(/\s+/g, ' ')
  if (/^open[ -]?ai(?:$|[ (.-])/i.test(vendor) || /^(?:gpt(?:-|$)|o-series)$/i.test(vendor)) return 'OpenAI'
  return aliases.get(key(vendor)) ?? vendor
}

export function canonicalRow(row) {
  const vendor = canonicalVendor(row.vendor)
  if (vendor !== 'OpenAI') return vendor === row.vendor ? row : { ...row, vendor }
  const gpt = /^(?:gpt|o[- ]?series|o[1345]|chatgpt)/i.test(row.family) || /^(?:gpt|o[1345])/i.test(row.model)
  return { ...row, vendor, family: gpt ? 'GPT' : row.family }
}
