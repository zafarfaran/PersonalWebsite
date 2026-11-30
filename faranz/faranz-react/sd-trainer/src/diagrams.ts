// Diagrams: one Excalidraw scene per question. Each is kept in this browser's IndexedDB and, when you are signed
// in (see /account.js), saved to your account as a file on the server. The progress document only holds a small
// index ({at, n} per question), which is how another device learns that a newer diagram exists.

import { getState, noteDiagram } from './store'

const API = 'https://api-production-2e686d96.up.railway.app'
const APP = 'sysdesign'

export interface Scene {
  elements: readonly unknown[]
  files: Record<string, unknown>
  appState: { viewBackgroundColor?: string }
}

interface Saved {
  scene: Scene
  at: number
  /** False until the server has this version. */
  synced: boolean
}

// ---- this browser ----

let dbp: Promise<IDBDatabase> | null = null
function db() {
  dbp ??= new Promise((done, fail) => {
    const req = indexedDB.open('sd-trainer', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('diagrams')
    req.onsuccess = () => done(req.result)
    req.onerror = () => fail(req.error)
  })
  return dbp
}

async function idb<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const store = (await db()).transaction('diagrams', mode).objectStore('diagrams')
  return new Promise((done, fail) => {
    const req = work(store)
    req.onsuccess = () => done(req.result as T)
    req.onerror = () => fail(req.error)
  })
}

const getLocal = (id: string) => idb<Saved | undefined>('readonly', s => s.get(id)).catch(() => undefined)
const putLocal = (id: string, saved: Saved) => idb('readwrite', s => s.put(saved, id)).catch(() => undefined)
const allLocal = async () => {
  const keys = await idb<string[]>('readonly', s => s.getAllKeys()).catch(() => [] as string[])
  return keys
}

// ---- the account ----

function token(): string | null {
  try {
    return JSON.parse(localStorage.getItem('faranz-account:v1') ?? 'null')?.token ?? null
  } catch {
    return null
  }
}
export const signedIn = () => !!token()

async function call(path: string, init: RequestInit = {}) {
  const t = token()
  if (!t) throw new Error('signed out')
  const res = await fetch(API + path, { ...init, headers: { 'content-type': 'application/json', authorization: `Bearer ${t}` } })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(body.error || `Server said ${res.status}`)
  return body
}

/** Ask the server for its copy and keep it if it is newer than ours. */
async function pull(id: string, local: Saved | undefined): Promise<Saved | undefined> {
  const known = getState().diagrams[id]
  if (!signedIn() || (local && known && known.at <= local.at)) return local
  try {
    const body = await call(`/files/${APP}/${id}`)
    const remote = body.data as { scene: Scene; at: number }
    if (!local || remote.at > local.at) {
      const saved = { scene: remote.scene, at: remote.at, synced: true }
      await putLocal(id, saved)
      return saved
    }
  } catch {
    // not on the server, or offline: use what this browser has
  }
  return local
}

async function push(id: string, saved: Saved) {
  await call(`/files/${APP}/${id}`, { method: 'PUT', body: JSON.stringify({ data: { scene: saved.scene, at: saved.at } }) })
  const now = await getLocal(id)
  if (now && now.at === saved.at) await putLocal(id, { ...now, synced: true })
}

// ---- what the app uses ----

export type SyncState = 'local' | 'saving' | 'saved' | 'error'
const syncListeners = new Set<(id: string, s: SyncState, msg?: string) => void>()
export const onSync = (fn: (id: string, s: SyncState, msg?: string) => void) => (syncListeners.add(fn), () => void syncListeners.delete(fn))
const tell = (id: string, s: SyncState, msg?: string) => syncListeners.forEach(fn => fn(id, s, msg))

export async function loadDiagram(id: string): Promise<Scene | null> {
  const saved = await pull(id, await getLocal(id))
  return saved?.scene ?? null
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()

/** Save locally now, and to the account a moment after the drawing stops changing. */
export async function saveDiagram(id: string, scene: Scene) {
  const at = Date.now()
  const live = scene.elements.filter(e => !(e as { isDeleted?: boolean }).isDeleted)
  const saved: Saved = { scene: { ...scene, elements: live }, at, synced: false }
  await putLocal(id, saved)
  noteDiagram(id, { at, n: live.length })
  if (!signedIn()) return tell(id, 'local')
  clearTimeout(timers.get(id))
  tell(id, 'saving')
  timers.set(
    id,
    setTimeout(() => {
      push(id, saved).then(
        () => tell(id, 'saved'),
        err => tell(id, 'error', String(err.message ?? err)),
      )
    }, 1500),
  )
}

/** Send every diagram the server has not got yet: after signing in, or after being offline. */
export async function pushPending() {
  if (!signedIn()) return
  for (const id of await allLocal()) {
    const saved = await getLocal(id)
    if (saved && !saved.synced) await push(id, saved).catch(() => {})
  }
}

/** Download or upload a scene as an .excalidraw file, the format excalidraw.com opens. */
export function exportFile(name: string, scene: Scene) {
  const json = JSON.stringify({ type: 'excalidraw', version: 2, source: location.origin, ...scene }, null, 2)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  a.download = `${name}.excalidraw`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
