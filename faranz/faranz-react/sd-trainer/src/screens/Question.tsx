import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { hasDiagram, LEVELS, neighbours, statusOf, STATUS_LABEL, trackOf } from '../lib'
import { href } from '../router'
import { addLink, logAttempt, removeLink, setConf, setNotes, setStatus, useStore, type Status } from '../store'
import { isConcept, type Concept, type Entry, type Item } from '../types'

const Board = lazy(() => import('../components/Board'))

type Section = { key: string; label: string; kind: 'list' | 'dives' | 'qa'; get: (i: Item) => unknown }

const ENTRY_SECTIONS: Section[] = [
  { key: 'clarify', label: 'Questions to ask first', kind: 'list', get: i => (i as Entry).clarify },
  { key: 'functional', label: 'Functional requirements', kind: 'list', get: i => (i as Entry).functional },
  { key: 'nonFunctional', label: 'Non-functional requirements', kind: 'list', get: i => (i as Entry).nonFunctional },
  { key: 'estimates', label: 'Back-of-envelope estimates', kind: 'list', get: i => (i as Entry).estimates },
  { key: 'api', label: 'API', kind: 'list', get: i => (i as Entry).api },
  { key: 'data', label: 'Data model and storage', kind: 'list', get: i => (i as Entry).data },
  { key: 'architecture', label: 'High-level design', kind: 'list', get: i => (i as Entry).architecture },
  { key: 'deepDives', label: 'Deep dives', kind: 'dives', get: i => (i as Entry).deepDives },
  { key: 'tradeoffs', label: 'Trade-offs', kind: 'list', get: i => (i as Entry).tradeoffs },
  { key: 'failures', label: 'Failures and edge cases', kind: 'list', get: i => (i as Entry).failures },
  { key: 'followUps', label: 'Interviewer follow-ups', kind: 'qa', get: i => (i as Entry).followUps },
  { key: 'tips', label: 'Tips for this round', kind: 'list', get: i => (i as Entry).tips },
]

const CONCEPT_SECTIONS: Section[] = [
  { key: 'explain', label: 'How it works', kind: 'list', get: i => (i as Concept).explain },
  { key: 'whenToUse', label: 'When to use it, and when not', kind: 'list', get: i => (i as Concept).whenToUse },
  { key: 'numbers', label: 'Numbers to know', kind: 'list', get: i => (i as Concept).numbers },
  { key: 'tradeoffs', label: 'Options and trade-offs', kind: 'list', get: i => (i as Concept).tradeoffs },
  { key: 'pitfalls', label: 'Common mistakes', kind: 'list', get: i => (i as Concept).pitfalls },
  { key: 'followUps', label: 'Follow-up questions', kind: 'qa', get: i => (i as Concept).followUps },
]

function FollowUp({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const at = text.indexOf(' → ')
  const [q, a] = at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 3)]
  return (
    <li>
      {q}{' '}
      {a &&
        (open ? (
          <span className="answer">→ {a}</span>
        ) : (
          <button className="link" onClick={() => setOpen(true)}>
            show answer
          </button>
        ))}
    </li>
  )
}

function Body({ section, item }: { section: Section; item: Item }) {
  const value = section.get(item)
  if (section.kind === 'dives')
    return (
      <div className="dives">
        {(value as Entry['deepDives']).map(d => (
          <div key={d.title}>
            <h4>{d.title}</h4>
            <ul>{d.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
          </div>
        ))}
      </div>
    )
  const list = value as string[]
  if (!list.length) return <p className="muted">Nothing here for this one.</p>
  if (section.kind === 'qa') return <ul>{list.map((f, i) => <FollowUp key={i} text={f} />)}</ul>
  return <ul>{list.map((p, i) => <li key={i}>{p}</li>)}</ul>
}

const TIMES = [45, 35, 60, 20]

function Timer({ id }: { id: string }) {
  const [length, setLength] = useState(45)
  const [left, setLeft] = useState(45 * 60)
  const [running, setRunning] = useState(false)
  const [logged, setLogged] = useState(false)
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setLeft(l => (l <= 1 ? (setRunning(false), 0) : l - 1)), 1000)
    return () => clearInterval(t)
  }, [running])
  const used = Math.round((length * 60 - left) / 60)
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const reset = (mins = length) => (setRunning(false), setLength(mins), setLeft(mins * 60), setLogged(false))
  return (
    <div className="timer">
      <span className={left < 300 && left > 0 ? 'clock accent' : left === 0 ? 'clock bad' : 'clock'}>
        {mm}:{ss}
      </span>
      <button className="btn small" onClick={() => setRunning(r => !r)}>{running ? 'Pause' : left === length * 60 ? 'Start round' : 'Resume'}</button>
      <select value={length} onChange={e => reset(Number(e.target.value))} aria-label="Round length">
        {TIMES.map(t => <option key={t} value={t}>{t} min</option>)}
      </select>
      {used >= 1 && !running && !logged && (
        <button className="btn small primary" onClick={() => (logAttempt(id, used), setLogged(true))}>
          Log attempt ({used} min)
        </button>
      )}
      {logged && <span className="note good">Logged</span>}
      {(used >= 1 || logged) && !running && (
        <button className="link" onClick={() => reset()}>reset</button>
      )}
    </div>
  )
}

function Links({ id }: { id: string }) {
  const s = useStore()
  const links = s.items[id]?.links ?? []
  const [url, setUrl] = useState('')
  const [label, setLabel] = useState('')
  const ok = /^https?:\/\/\S+$/.test(url.trim())
  const add = () => {
    if (!ok) return
    const u = url.trim()
    addLink(id, u, label.trim() || (u.includes('excalidraw.com') ? 'Excalidraw diagram' : new URL(u).hostname))
    setUrl('')
    setLabel('')
  }
  return (
    <div className="links">
      {links.length > 0 && (
        <ul>
          {links.map(l => (
            <li key={l.id}>
              <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>{' '}
              <span className="note">{new Date(l.at).toLocaleDateString()}</span>{' '}
              <button className="link bad" onClick={() => removeLink(id, l.id)}>remove</button>
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <input className="grow" placeholder="Paste a link: an excalidraw.com share link, an article, a video…" value={url} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <input placeholder="Label (optional)" value={label} onChange={e => setLabel(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} />
        <button className="btn small" disabled={!ok} onClick={add}>Attach</button>
      </div>
    </div>
  )
}

function Notes({ id }: { id: string }) {
  const s = useStore()
  const [text, setText] = useState(s.items[id]?.notes ?? '')
  const timer = useRef<ReturnType<typeof setTimeout>>()
  // pick up a copy that arrived from another device
  const saved = s.items[id]?.notes ?? ''
  useEffect(() => {
    if (!timer.current) setText(saved)
  }, [saved])
  return (
    <textarea
      className="notes"
      placeholder="Your answer outline: requirements, numbers, components, the deep dive you'd pick, trade-offs…"
      value={text}
      onChange={e => {
        const v = e.target.value
        setText(v)
        clearTimeout(timer.current)
        timer.current = setTimeout(() => ((timer.current = undefined), setNotes(id, v)), 400)
      }}
    />
  )
}

export function QuestionPage({ item }: { item: Item }) {
  const s = useStore()
  const sections = isConcept(item) ? CONCEPT_SECTIONS : ENTRY_SECTIONS
  const [shown, setShown] = useState<Set<string>>(new Set())
  const [board, setBoard] = useState(false)
  const status = statusOf(s, item.id)
  const conf = s.items[item.id]?.conf ?? 0
  const attempts = s.items[item.id]?.attempts ?? []
  const diagram = s.diagrams[item.id]
  const { prev, next, index, total } = neighbours(item)
  const track = trackOf(item.track)
  const nextHidden = sections.find(sec => !shown.has(sec.key))
  const toggle = (key: string) => setShown(old => { const n = new Set(old); n.has(key) ? n.delete(key) : n.add(key); return n })

  return (
    <main className="screen">
      <div className="apphead">
        <a className="back" href={href('t', item.track)}>← {track.title}</a>
        <span className="note">{index + 1} of {total}</span>
        <span className="spacer" />
        {prev && <a className="btn small" href={href('q', prev.id)}>← Previous</a>}
        {next && <a className="btn small" href={href('q', next.id)}>Next →</a>}
      </div>

      <h1 className="title">{item.title}</h1>
      <div className="chips">
        <span className={`chip lvl-${item.level}`}>{LEVELS[item.level]}</span>
        {item.tags.map(t => <a key={t} className="chip tag" href={href('t', 'all', t)}>{t}</a>)}
        {'askedAt' in item && item.askedAt?.length ? <span className="note">Asked at {item.askedAt.join(', ')}</span> : null}
      </div>

      <section className="prompt">
        <div className="who">Interviewer</div>
        <p>{item.prompt}</p>
      </section>

      <div className="controls">
        <div className="seg" role="group" aria-label="Status">
          {(['todo', 'trying', 'done'] as Status[]).map(st => (
            <button key={st} className={status === st ? `on st-${st}` : ''} onClick={() => setStatus(item.id, st)}>
              {status === st && st === 'done' ? '✓ ' : ''}{STATUS_LABEL[st]}
            </button>
          ))}
        </div>
        <div className="conf" title="How confident would you be doing this in an interview tomorrow?">
          <span className="note">Confidence</span>
          {[1, 2, 3].map(n => (
            <button key={n} className={conf >= n ? 'on' : ''} aria-label={`Confidence ${n} of 3`} onClick={() => setConf(item.id, conf === n ? n - 1 : n)} />
          ))}
        </div>
        <span className="spacer" />
        {!isConcept(item) && <Timer key={item.id} id={item.id} />}
      </div>
      {attempts.length > 0 && (
        <p className="note">
          {attempts.length} attempt{attempts.length > 1 ? 's' : ''} logged, last {new Date(attempts[0].at).toLocaleDateString()} ({attempts[0].mins} min)
        </p>
      )}

      <section className="block">
        <div className="blockhead">
          <h2>Hints and model answer</h2>
          <span className="note">Hidden until you ask. Try the round first, then check yourself section by section.</span>
          <span className="spacer" />
          {nextHidden && <button className="btn small primary" onClick={() => toggle(nextHidden.key)}>Reveal next: {nextHidden.label}</button>}
          <button className="link" onClick={() => setShown(shown.size === sections.length ? new Set() : new Set(sections.map(x => x.key)))}>
            {shown.size === sections.length ? 'hide all' : 'show all'}
          </button>
        </div>
        <div className="sections">
          {sections.map((sec, i) => (
            <div key={sec.key} className={shown.has(sec.key) ? 'sec open' : 'sec'}>
              <button className="sechead" onClick={() => toggle(sec.key)} aria-expanded={shown.has(sec.key)}>
                <span className="n">{String(i + 1).padStart(2, '0')}</span> {sec.label}
                <span className="spacer" />
                <span className="note">{shown.has(sec.key) ? 'hide' : 'reveal'}</span>
              </button>
              {shown.has(sec.key) && <div className="secbody"><Body section={sec} item={item} /></div>}
            </div>
          ))}
        </div>
      </section>

      <section className="block">
        <div className="blockhead"><h2>Your notes</h2></div>
        <Notes key={item.id} id={item.id} />
      </section>

      <section className="block">
        <div className="blockhead">
          <h2>Diagram</h2>
          <span className="note">{hasDiagram(s, item.id) ? `${diagram!.n} shapes, saved ${new Date(diagram!.at).toLocaleString()}` : 'Draw your design in Excalidraw. It saves as you go.'}</span>
          <span className="spacer" />
          <button className="btn small" onClick={() => setBoard(b => !b)}>{board ? 'Close board' : hasDiagram(s, item.id) ? 'Open your diagram' : 'Open a board'}</button>
        </div>
        {board && (
          <Suspense fallback={<div className="board loading muted">Loading Excalidraw…</div>}>
            <Board key={item.id} id={item.id} title={item.title} />
          </Suspense>
        )}
      </section>

      <section className="block">
        <div className="blockhead"><h2>Attachments</h2><span className="note">Links to an Excalidraw share link, a write-up, a video.</span></div>
        <Links id={item.id} />
      </section>

      <div className="apphead bottom">
        {prev ? <a className="btn small" href={href('q', prev.id)}>← {prev.title}</a> : <span />}
        <span className="spacer" />
        {next && <a className="btn small" href={href('q', next.id)}>{next.title} →</a>}
      </div>
    </main>
  )
}
