import { useEffect } from 'react'
import { itemById } from './content'
import { pushPending } from './diagrams'
import { href, useRoute } from './router'
import { Home } from './screens/Home'
import { List } from './screens/List'
import { ProgressPage } from './screens/Progress'
import { QuestionPage } from './screens/Question'
import { TRACKS, type TrackId } from './types'

function NotFound({ what }: { what: string }) {
  return (
    <main className="screen">
      <p className="muted">That {what} does not exist. <a href={href()}>Back to the start</a>.</p>
    </main>
  )
}

function Screen({ route }: { route: string[] }) {
  const [page, a, b] = route
  switch (page) {
    case undefined:
      return <Home />
    case 't':
      return a === 'all' || TRACKS.some(t => t.id === a) ? <List key={`${a}/${b ?? ''}`} track={a as TrackId | 'all'} tag={b} /> : <NotFound what="track" />
    case 'q': {
      const item = itemById(a ?? '')
      return item ? <QuestionPage key={item.id} item={item} /> : <NotFound what="question" />
    }
    case 'progress':
      return <ProgressPage />
    default:
      return <NotFound what="page" />
  }
}

export function App() {
  const route = useRoute()
  useEffect(() => {
    // diagrams drawn while signed out, or offline, go up once there is an account to save them to
    pushPending()
    const t = setInterval(pushPending, 60_000)
    return () => clearInterval(t)
  }, [])
  return (
    <>
      <header className="topbar">
        <a className="brand" href={href()}>
          <span className="good">~/system-design</span> <span className="accent">$</span> trainer
        </a>
        <nav>
          <a href={href()} className={route.length === 0 ? 'on' : ''}>Home</a>
          <a href={href('t', 'all')} className={route[0] === 't' || route[0] === 'q' ? 'on' : ''}>Questions</a>
          <a href={href('progress')} className={route[0] === 'progress' ? 'on' : ''}>Progress</a>
          <a href="https://faranz.com/">faranz.com ↗</a>
        </nav>
      </header>
      <Screen route={route} />
      <footer className="credits">
        Built by <a href="https://faranz.com/">Faran Zafar</a>. Diagrams by <a href="https://excalidraw.com/">Excalidraw</a>.
      </footer>
    </>
  )
}
