// One organisation must appear as one vendor group in every chart, legend and filter.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { canonicalVendor } from '../src/reports/2026-12-ai-tracker/vendors.js'

const organisations = [
  ['Google DeepMind', 'Google', 'Google DeepMind', 'Google DeepMind,Google', 'Google DeepMind, Google'],
  ['Mistral AI', 'Mistral', 'Mistral AI', 'Mistral AI,Nvidia'],
  ['Microsoft', 'Microsoft', 'Microsoft Research', 'Microsoft Research / partners'],
  ['Meta', 'Meta', 'Meta AI'],
  ['Moonshot AI', 'Moonshot', 'Moonshot AI'],
  ['Z.ai', 'Z.ai', 'Z.ai (Zhipu AI)'],
  ['NVIDIA', 'NVIDIA', 'Nvidia', 'NVIDIA Research'],
  ['Alibaba', 'Alibaba', 'Alibaba Qwen', 'Alibaba DAMO Academy', 'Alibaba Cloud'],
  ['Huawei', 'Huawei CRI EAI Team', 'Huawei Noah EAI Team', 'Huawei Technologies Co., Ltd.'],
  ['Xiaomi', 'Xiaomi', 'Xiaomi Robotics'],
  ['DeepSeek', 'DeepSeek', 'DeepSeek,Peking University'],
  ['OpenAI', 'OpenAI', 'Open AI', 'GPT', 'o-series'],
  ['Thinking Machines Lab', 'Thinking Machines', 'Thinking Machines Lab'],
  ['POSTECH', 'POSTECH', 'Postech'],
  ['StarVLA', 'StarVLA', 'StarVLA Community'],
  ['Hugging Face', 'Hugging Face', 'Hugging Face,ServiceNow,Nvidia,BigCode'],
]
const failures = []
for (const [expected, ...variants] of organisations) {
  const groups = [...new Set(variants.map(canonicalVendor))]
  if (groups.length !== 1 || groups[0] !== expected) failures.push(`${expected}: ${variants.map((v) => `${v} → ${canonicalVendor(v)}`).join(', ')}`)
}

// Every raw vendor in the published snapshot: canonical names that still share a leading
// organisation word are split groups, unless they are listed as genuinely distinct.
const distinct = new Set(['beijing', 'independent', 'stanford', 'the', 'university'])
const { sources } = JSON.parse(readFileSync(new URL('../public/data/ai-tracker.json', import.meta.url)))
const byWord = new Map()
for (const { rows } of Object.values(sources)) {
  for (const { vendor } of rows) {
    const name = canonicalVendor(vendor)
    assert.equal(canonicalVendor(name), name, `canonicalVendor is not idempotent for ${vendor}`)
    const word = name.toLowerCase().split(/[\s,/(]+/)[0]
    if (!byWord.has(word)) byWord.set(word, new Set())
    byWord.get(word).add(name)
  }
}
for (const [word, names] of byWord) {
  if (names.size > 1 && !distinct.has(word)) failures.push(`split groups for "${word}": ${[...names].join(' | ')}`)
}
assert.deepEqual(failures, [], `\n${failures.join('\n')}`)
console.log('tracker vendors ok')
