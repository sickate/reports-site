import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { brandColor } from '../src/reports/2026-12-ai-tracker/brands.js'

const namedColors = [
  ['OpenAI', 'GPT', '#FFFFFF'],
  ['Anthropic', 'Claude', '#D97757'],
  ['Google', 'Gemini', '#9294FF'],
  ['Google DeepMind, Google', 'Gemini', '#9294FF'],
  ['xAI', 'Grok', '#A8B1BE'],
  ['DeepSeek', 'DeepSeek', '#5A79FE'],
  ['Alibaba', 'Qwen', '#AE86F5'],
  ['Alibaba Qwen', 'Qwen-RobotManip', '#AE86F5'],
  ['Moonshot AI', 'Kimi', '#00F6FF'],
  ['Z.ai (Zhipu AI)', 'GLM', '#DFE2E7'],
  ['Meta AI', 'Llama', '#128AFF'],
  ['MiniMax', 'MiniMax', '#F7668C'],
  ['Mistral AI,Nvidia', 'Mistral', '#FEAE01'],
  ['NVIDIA', 'GR00T', '#76B900'],
  ['AgiBot', 'GO', '#37A1CD'],
  ['Physical Intelligence', 'π0', '#C9D2D1'],
  ['Xiaomi Robotics', 'MiMo', '#FF6900'],
]
for (const [vendor, family, color] of namedColors) {
  const row = { vendor, family, model: `${family} model` }
  assert.equal(brandColor(row, 'vendor'), color, vendor)
  assert.equal(brandColor(row, 'family'), color, family)
}

const fallback = { vendor: '新机器人团队', family: 'Shared robot family', model: 'Robot v1' }
assert.match(brandColor(fallback, 'vendor'), /^hsl\(\d{1,3} 65% 72%\)$/)
assert.equal(brandColor(fallback, 'vendor'), brandColor({ ...fallback, family: 'Claude', model: 'Claude 2' }, 'vendor'))
assert.equal(brandColor(fallback, 'family'), brandColor({ ...fallback, vendor: 'Anthropic', model: 'Claude 2' }, 'family'))
assert.equal(brandColor(fallback, 'family'), brandColor({ family: '  Shared   ROBOT family  ' }, 'family'))
assert.notEqual(brandColor(fallback, 'vendor'), brandColor(fallback, 'family'))

function luminance(channels) {
  const [red, green, blue] = channels.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  )
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

function hexChannels(color) {
  return color.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255)
}

const backgroundChannels = hexChannels('#101c30')
const background = luminance(backgroundChannels)
const contrast = (channels) => (luminance(channels) + 0.05) / (background + 0.05)
const assertContrast = (channels, color) => {
  assert.ok(contrast(channels) >= 4.5, color)
  const dimmed = channels.map((channel, index) => channel * 0.8 + backgroundChannels[index] * 0.2)
  assert.ok(contrast(dimmed) >= 3, `${color} at 80% opacity`)
}

const { sources } = JSON.parse(readFileSync(new URL('../public/data/ai-tracker.json', import.meta.url)))
for (const { rows } of Object.values(sources)) {
  for (const row of rows) {
    for (const group of ['vendor', 'family']) {
      const color = brandColor(row, group)
      if (color.startsWith('#')) {
        assert.match(color, /^#[0-9A-F]{6}$/)
        assertContrast(hexChannels(color), color)
      } else {
        // At fixed saturation and lightness, blue has the darkest luminance of every fallback hue.
        assert.match(color, /^hsl\((?:\d|[1-9]\d|[12]\d{2}|3[0-5]\d) 65% 72%\)$/)
      }
    }
  }
}
assertContrast([0.538, 0.538, 0.902], 'hsl(240 65% 72%)')
