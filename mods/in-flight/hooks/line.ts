import type { Item, Wakeup } from '../types'

const MAX_LABEL = 40
const MIN_LABEL = 8

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

export const elapsed = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m`
  return minutes % 60 === 0 ? `${minutes / 60}h` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

const two = (n: number) => String(n).padStart(2, '0')

const wakes = ({ at, schedule }: Wakeup) => {
  if (at === undefined) return `repeats ${schedule}`
  const time = new Date(at)
  return `wakes ${two(time.getHours())}:${two(time.getMinutes())}`
}

export const fireTime = (schedule: string, now: number): number | undefined => {
  const [minute, hour, day, month] = schedule.trim().split(/\s+/).map(field => (/^\d+$/.test(field) ? Number(field) : NaN))
  if (minute === undefined || hour === undefined || day === undefined || month === undefined) return undefined
  if ([minute, hour, day, month].some(Number.isNaN)) return undefined
  const year = new Date(now).getFullYear()
  const at = new Date(year, month - 1, day, hour, minute).getTime()
  // A December session's January wakeup is next year's.
  return at < now - 180 * 86_400_000 ? new Date(year + 1, month - 1, day, hour, minute).getTime() : at
}

export const lineOf = (items: readonly Item[], wakeups: readonly Wakeup[], now: number, columns: number) => {
  const sorted = [...items].sort((a, b) => a.startedAt - b.startedAt)
  const [next] = [...wakeups].sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity))
  const head = items.length > 0 ? `⏳ ${items.length} running` : '⏰'
  const tail = next === undefined ? [] : [wakes(next)]
  // The emoji takes two cells and counts as one character.
  const room = columns - head.length - 1

  const rest = (shown: number, max: number) => {
    const parts = sorted.slice(0, shown).map(item => `${cut(item.label, max)} ${elapsed(now - item.startedAt)}`)
    if (shown < sorted.length) parts.push(`+${sorted.length - shown} more`)
    return [...parts, ...tail].map((part, i) => (i === 0 && items.length === 0 ? ` ${part}` : ` · ${part}`)).join('')
  }

  for (let shown = sorted.length; shown > 1; shown--) {
    const text = rest(shown, MAX_LABEL)
    if (text.length <= room) return { head, rest: text }
  }
  const one = rest(1, MAX_LABEL)
  if (one.length <= room || sorted[0] === undefined) return { head, rest: one }
  const over = one.length - room
  return { head, rest: rest(1, Math.max(MIN_LABEL, Math.min(MAX_LABEL, sorted[0].label.length) - over)) }
}
