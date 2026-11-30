import { useMemo, useState } from 'react'
import { BY_TRACK, ITEMS } from '../content'
import { counts, hasDiagram, LEVELS, matches, randomTodo, statusOf, STATUS_LABEL, trackOf } from '../lib'
import { go, href } from '../router'
import { useStore, type Status } from '../store'
import { TRACKS, type Level, type TrackId } from '../types'
import { Meter } from './Home'

/** One track's questions, or all of them ("all"), with search and filters. `tag` comes from a tag link. */
export function List({ track, tag }: { track: TrackId | 'all'; tag?: string }) {
  const s = useStore()
  const [q, setQ] = useState(tag ?? '')
  const [level, setLevel] = useState<Level | ''>('')
  const [status, setStatus] = useState<Status | ''>('')
  const base = track === 'all' ? ITEMS : BY_TRACK[track]
  const shown = useMemo(
    () => base.filter(i => matches(i, q) && (!level || i.level === level) && (!status || statusOf(s, i.id) === status)),
    [base, q, level, status, s],
  )
  const c = counts(s, base)
  const info = track === 'all' ? { title: 'All questions', blurb: 'Every prompt in every track.' } : trackOf(track)

  return (
    <main className="screen">
      <div className="apphead">
        <a className="back" href={href()}>← Home</a>
        <span className="spacer" />
        <select value={track} onChange={e => go('t', e.target.value)} aria-label="Track">
          <option value="all">All tracks</option>
          {TRACKS.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>
      <h1 className="title">{info.title}</h1>
      <p className="muted">{info.blurb}</p>
      <div className="trackmeter">
        <Meter value={c.share} />
        <span className="note">{c.done} done · {c.trying} in progress · {c.total} in all</span>
        {track !== 'fundamentals' && (
          <button className="btn small" onClick={() => { const p = randomTodo(s, track === 'all' ? undefined : track); if (p) go('q', p.id) }}>
            Random from here
          </button>
        )}
      </div>

      <div className="filters">
        <input className="grow" placeholder="Search titles, tags, prompts…" value={q} onChange={e => setQ(e.target.value)} />
        <select value={level} onChange={e => setLevel(e.target.value as Level | '')} aria-label="Level">
          <option value="">Any level</option>
          {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={status} onChange={e => setStatus(e.target.value as Status | '')} aria-label="Status">
          <option value="">Any status</option>
          {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      {shown.length === 0 && <p className="muted">{base.length === 0 ? 'The questions for this track are still being written.' : 'Nothing matches.'}</p>}
      <ul className="rows">
        {shown.map(i => {
          const st = statusOf(s, i.id)
          const conf = s.items[i.id]?.conf ?? 0
          return (
            <li key={i.id}>
              <a href={href('q', i.id)} className={`rowlink st-${st}`}>
                <span className={`dot st-${st}`} aria-label={STATUS_LABEL[st]} />
                <span className="rowtitle">
                  {i.title}
                  {track === 'all' && <span className="note"> · {trackOf(i.track).title}</span>}
                </span>
                <span className="rowmeta">
                  {hasDiagram(s, i.id) && <span className="note" title="Has a diagram">◇ diagram</span>}
                  {conf > 0 && <span className="note" title="Confidence">{'●'.repeat(conf)}{'○'.repeat(3 - conf)}</span>}
                  <span className={`chip lvl-${i.level}`}>{LEVELS[i.level]}</span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
