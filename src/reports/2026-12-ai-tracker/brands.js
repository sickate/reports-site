// See docs/ai-tracker-colors.md for the source colors and chart adaptations.
const colors = new Map(
  [
    ['#FFFFFF', 'openai', 'gpt'],
    ['#D6E4EC', 'o-series'],
    ['#D97757', 'anthropic', 'claude'],
    ['#9294FF', 'google', 'google deepmind', 'google deepmind,google', 'gemini', 'gemini robotics'],
    ['#A8B1BE', 'xai', 'grok', 'spacexai', 'spacex super intelligence'],
    ['#5A79FE', 'deepseek', 'deepseek,peking university'],
    ['#AE86F5', 'alibaba', 'alibaba cloud', 'alibaba qwen', 'qwen', 'qwen-robotmanip'],
    ['#00F6FF', 'moonshot', 'moonshot ai', 'kimi'],
    ['#DFE2E7', 'z.ai', 'z.ai (zhipu ai)', 'zhipu ai', 'glm'],
    ['#128AFF', 'meta', 'meta ai', 'llama'],
    ['#78B1FA', 'muse'],
    ['#F7668C', 'minimax'],
    ['#FEAE01', 'mistral', 'mistral ai', 'mistral ai,nvidia'],
    ['#76B900', 'nvidia', 'nvidia research', 'nemotron', 'gr00t', 'cosmos policy'],
    ['#37A1CD', 'agibot', 'go'],
    ['#C9D2D1', 'physical intelligence', 'π0'],
    ['#ABBDB6', 'π0.5'],
    ['#FF6900', 'xiaomi', 'xiaomi robotics', 'mimo'],
  ].flatMap(([color, ...aliases]) => aliases.map((alias) => [alias, color])),
)

export function brandColor(row, group) {
  const label = (row[group] ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ')
  const color = colors.get(label)
  if (color) return color

  // Hash the displayed group so adding, filtering, or reordering rows preserves its color.
  let hash = 2166136261
  for (const character of label) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619)
  }
  return `hsl(${(hash >>> 0) % 360} 65% 72%)`
}
