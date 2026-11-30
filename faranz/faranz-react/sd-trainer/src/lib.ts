import { BY_TRACK, ITEMS } from './content'
import type { Progress, State, Status } from './store'
import { TRACKS, type Item, type TrackId } from './types'

export const trackOf = (id: TrackId) => TRACKS.find(t => t.id === id)!
export const statusOf = (s: State, id: string): Status => s.items[id]?.status ?? 'todo'
export const hasDiagram = (s: State, id: string) => (s.diagrams[id]?.n ?? 0) > 0

export function counts(s: State, items: Item[]) {
  const done = items.filter(i => statusOf(s, i.id) === 'done').length
  const trying = items.filter(i => statusOf(s, i.id) === 'trying').length
  return { done, trying, total: items.length, share: items.length ? done / items.length : 0 }
}

const DAY = 864e5

/** Done ones worth doing again: low confidence, or not touched for a while (longer the surer you were). */
export function dueForReview(s: State, now = Date.now()): Item[] {
  return ITEMS.filter(i => {
    const p: Progress | undefined = s.items[i.id]
    if (p?.status !== 'done') return false
    const conf = p.conf ?? 0
    const gap = [2, 5, 14, 30][conf] * DAY
    return now - (p.touched ?? p.doneAt ?? 0) > gap
  }).sort((a, b) => (s.items[a.id]?.conf ?? 0) - (s.items[b.id]?.conf ?? 0))
}

export function recent(s: State, n = 5): Item[] {
  return ITEMS.filter(i => s.items[i.id]?.touched)
    .sort((a, b) => (s.items[b.id]!.touched ?? 0) - (s.items[a.id]!.touched ?? 0))
    .slice(0, n)
}

/** A random question you have not done yet, from one track or all of them. */
export function randomTodo(s: State, track?: TrackId): Item | undefined {
  const pool = (track ? BY_TRACK[track] : ITEMS).filter(i => statusOf(s, i.id) !== 'done' && i.track !== 'fundamentals')
  const from = pool.length ? pool : track ? BY_TRACK[track] : ITEMS
  return from[Math.floor(Math.random() * from.length)]
}

export function neighbours(item: Item) {
  const list = BY_TRACK[item.track]
  const i = list.findIndex(x => x.id === item.id)
  return { prev: list[i - 1], next: list[i + 1], index: i, total: list.length }
}

export const LEVELS = { core: 'Core', medium: 'Medium', hard: 'Hard' } as const
export const STATUS_LABEL: Record<Status, string> = { todo: 'To do', trying: 'In progress', done: 'Done' }

export function matches(item: Item, q: string) {
  if (!q) return true
  const hay = `${item.title} ${item.tags.join(' ')} ${item.prompt} ${'askedAt' in item ? (item.askedAt ?? []).join(' ') : ''}`.toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .every(w => hay.includes(w))
}
