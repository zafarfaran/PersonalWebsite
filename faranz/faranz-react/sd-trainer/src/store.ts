import { useSyncExternalStore } from 'react'

// Progress lives in one localStorage entry, which /account.js copies to the signed-in account and back.
// Diagrams are too big for it and are kept separately (see diagrams.ts); only a small index of them is here.

export type Status = 'todo' | 'trying' | 'done'

export interface Link {
  id: string
  url: string
  label: string
  at: number
}

export interface Attempt {
  id: string
  at: number
  /** Minutes on the timer when the attempt was logged. */
  mins: number
}

export interface Progress {
  status?: Status
  /** How sure you would feel doing it in an interview tomorrow: 0 to 3. */
  conf?: number
  notes?: string
  links?: Link[]
  attempts?: Attempt[]
  /** When you last changed anything on it, for "continue where you left off". */
  touched?: number
  /** When it was marked done, for reviewing old ones. */
  doneAt?: number
}

export interface DiagramInfo {
  /** When the diagram was last saved, on any device. */
  at: number
  /** How many shapes it has; 0 means it was cleared. */
  n: number
}

export interface State {
  items: Record<string, Progress>
  diagrams: Record<string, DiagramInfo>
  days: string[]
}

const KEY = 'sd-trainer:v1'
const fresh = (): State => ({ items: {}, diagrams: {}, days: [] })

function load(): State {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (saved) return { ...fresh(), ...saved }
  } catch {
    // unreadable or blocked storage: start fresh, the app still works for this visit
  }
  return fresh()
}

let state = typeof localStorage === 'undefined' ? fresh() : load()
const listeners = new Set<() => void>()

function set(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // storage full or blocked: progress lasts for this visit only
  }
  listeners.forEach(l => l())
}

export const getState = () => state
export const useStore = () =>
  useSyncExternalStore(
    cb => (listeners.add(cb), () => listeners.delete(cb)),
    () => state,
    () => state,
  )

export const today = (now = Date.now()) => new Date(now).toISOString().slice(0, 10)
let counter = 0
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}`

export function update(id: string, change: Partial<Progress>, now = Date.now()) {
  const prev = state.items[id] ?? {}
  const next: Progress = { ...prev, ...change, touched: now }
  if (change.status === 'done' && prev.status !== 'done') next.doneAt = now
  const days = state.days.includes(today(now)) ? state.days : [...state.days, today(now)]
  set({ ...state, items: { ...state.items, [id]: next }, days })
}

export const setStatus = (id: string, status: Status) => update(id, { status })
export const setConf = (id: string, conf: number) => update(id, { conf })
export const setNotes = (id: string, notes: string) => update(id, { notes })

export function addLink(id: string, url: string, label: string) {
  const links = state.items[id]?.links ?? []
  update(id, { links: [{ id: newId(), url, label, at: Date.now() }, ...links] })
}

export function removeLink(id: string, linkId: string) {
  update(id, { links: (state.items[id]?.links ?? []).filter(l => l.id !== linkId) })
}

export function logAttempt(id: string, mins: number) {
  const prev = state.items[id]
  const attempts = prev?.attempts ?? []
  update(id, { attempts: [{ id: newId(), at: Date.now(), mins }, ...attempts], status: prev?.status === 'done' ? 'done' : 'trying' })
}

export function noteDiagram(id: string, info: DiagramInfo) {
  const days = state.days.includes(today()) ? state.days : [...state.days, today()]
  set({ ...state, diagrams: { ...state.diagrams, [id]: info }, days, items: { ...state.items, [id]: { ...state.items[id], touched: Date.now() } } })
}

export function resetAll() {
  set(fresh())
}
