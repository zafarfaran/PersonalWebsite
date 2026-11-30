// The Excalidraw board for one question. Loaded only when a board is opened: Excalidraw is large.
import { Excalidraw, MainMenu } from '@excalidraw/excalidraw'
import '@excalidraw/excalidraw/index.css'
import { useEffect, useRef, useState } from 'react'
import { exportFile, loadDiagram, onSync, saveDiagram, signedIn, type Scene, type SyncState } from '../diagrams'

type Elements = readonly { version: number; isDeleted?: boolean }[]

const versionOf = (els: Elements) => els.reduce((n, e) => n + e.version, 0)

export default function Board({ id, title }: { id: string; title: string }) {
  const [scene, setScene] = useState<Scene | null | undefined>(undefined)
  const [full, setFull] = useState(false)
  const [sync, setSync] = useState<{ s: SyncState; msg?: string } | null>(null)
  const last = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const latest = useRef<Scene | null>(null)

  useEffect(() => {
    let live = true
    loadDiagram(id).then(s => {
      if (!live) return
      latest.current = s
      last.current = s ? versionOf(s.elements as Elements) : 0
      setScene(s)
    })
    const off = onSync((which, s, msg) => which === id && setSync({ s, msg }))
    return () => {
      live = false
      off()
      // save anything still waiting when the board closes
      if (timer.current && latest.current) {
        clearTimeout(timer.current)
        saveDiagram(id, latest.current)
      }
    }
  }, [id])

  useEffect(() => {
    if (!full) return
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && e.shiftKey && setFull(false)
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', esc)
    }
  }, [full])

  if (scene === undefined) return <div className="board loading muted">Loading the board…</div>

  const status =
    sync?.s === 'saving' ? 'Saving…'
    : sync?.s === 'saved' ? 'Saved to your account'
    : sync?.s === 'error' ? `Saved in this browser only: ${sync.msg}`
    : sync?.s === 'local' || !signedIn() ? 'Saved in this browser. Sign in (bottom right) to keep it in your account.'
    : 'Changes save automatically'

  return (
    <div className={full ? 'board full' : 'board'}>
      <div className="boardbar">
        <span className={sync?.s === 'error' ? 'note bad' : 'note'}>{status}</span>
        <span className="spacer" />
        {latest.current && (
          <button className="btn small" onClick={() => latest.current && exportFile(id, latest.current)}>
            Download .excalidraw
          </button>
        )}
        <button className="btn small" onClick={() => setFull(f => !f)}>
          {full ? 'Exit full screen' : 'Full screen'}
        </button>
      </div>
      <div className="canvas">
        <Excalidraw
          theme="dark"
          name={title}
          initialData={{
            elements: (scene?.elements ?? []) as never,
            files: (scene?.files ?? {}) as never,
            appState: { viewBackgroundColor: scene?.appState?.viewBackgroundColor ?? '#121212' },
            scrollToContent: true,
          }}
          UIOptions={{ canvasActions: { toggleTheme: false } }}
          onChange={(elements, appState, files) => {
            const v = versionOf(elements as Elements)
            if (v === last.current) return
            last.current = v
            const used = new Set(elements.filter(e => !e.isDeleted && 'fileId' in e && e.fileId).map(e => (e as { fileId: string }).fileId))
            latest.current = {
              elements,
              files: Object.fromEntries(Object.entries(files).filter(([k]) => used.has(k))),
              appState: { viewBackgroundColor: appState.viewBackgroundColor },
            }
            clearTimeout(timer.current)
            timer.current = setTimeout(() => {
              timer.current = undefined
              if (latest.current) saveDiagram(id, latest.current)
            }, 700)
          }}
        >
          <MainMenu>
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.SaveAsImage />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.DefaultItems.ChangeCanvasBackground />
            <MainMenu.DefaultItems.Help />
          </MainMenu>
        </Excalidraw>
      </div>
    </div>
  )
}
