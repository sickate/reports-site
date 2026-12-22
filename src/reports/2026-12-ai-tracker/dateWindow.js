import { day } from './stats.js'

export const datePresets = [
  { id: '30d', label: '近30日', days: 30 },
  { id: '90d', label: '90日', days: 90 },
  { id: '180d', label: '180日', days: 180 },
  { id: '1y', label: '1年' },
  { id: 'all', label: '全部' },
]

export const isoDay = (value) => new Date(value).toISOString().slice(0, 10)

const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function windowForPreset(preset, min, max) {
  if (preset.id === 'all') return [min, max]
  if (preset.days) return [Math.max(min, max - (preset.days - 1) * day), max]

  const end = new Date(max)
  const previousYear = end.getUTCFullYear() - 1
  const month = end.getUTCMonth()
  const monthEnd = new Date(Date.UTC(previousYear, month + 1, 0)).getUTCDate()
  const anniversary = Date.UTC(previousYear, month, Math.min(end.getUTCDate(), monthEnd))
  return [Math.max(min, anniversary + day), max]
}

export function shiftWindow(part, [start, end], [min, max], days) {
  const delta = days * day
  if (part === 'start') return [clamp(start + delta, min, end), end]
  if (part === 'end') return [start, clamp(end + delta, start, max)]

  const newStart = clamp(start + delta, min, max - (end - start))
  return [newStart, newStart + (end - start)]
}

export function arrowDelta(key, span) {
  switch (key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      return -1
    case 'ArrowRight':
    case 'ArrowUp':
      return 1
    case 'PageDown':
      return -Math.max(1, Math.round(span / 10))
    case 'PageUp':
      return Math.max(1, Math.round(span / 10))
    case 'Home':
      return -span
    case 'End':
      return span
    default:
      return null
  }
}
