import { BY_TRACK, ITEMS } from '../content'
import { counts, dueForReview, randomTodo, recent, statusOf, STATUS_LABEL } from '../lib'
import { go, href } from '../router'
import { useStore } from '../store'
import { TRACKS } from '../types'

export function Meter({ value }: { value: number }) {
  return (
    <div className="meter" role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${Math.round(value * 100)}%` }} />
    </div>
  )
}

const STEPS: [string, string, string][] = [
  ['1', 'Clarify', 'Users, core flows, scale, what is out of scope. 3 to 5 minutes. Write the requirements down.'],
  ['2', 'Estimate', 'Only the numbers that change the design: QPS, storage, bandwidth, latency budget.'],
  ['3', 'API and data', 'The main endpoints or events, the entities and their keys, and which store and why.'],
  ['4', 'High-level design', 'Boxes and arrows for the main flows, end to end, before optimising anything.'],
  ['5', 'Deep dives', 'Pick the two hardest parts, or the ones the interviewer steers you to, and go deep.'],
  ['6', 'Wrap up', 'Bottlenecks, failures, monitoring, and what you would do with more time.'],
]

export function Home() {
  const s = useStore()
  const all = counts(s, ITEMS)
  const due = dueForReview(s)
  const last = recent(s, 4)
  const random = () => {
    const pick = randomTodo(s)
    if (pick) go('q', pick.id)
  }
  return (
    <main className="screen">
      <section className="hero">
        <div>
          <h1>System design, every kind of round</h1>
          <p className="muted">
            {ITEMS.length} interviewer prompts across product systems, infrastructure, ML, AI engineering and quant. Everything past the prompt is
            hidden until you ask for it. Draw your answer in Excalidraw, take notes, time yourself, and mark it done.
          </p>
        </div>
        <div className="herostats">
          <div className="big">{all.done}<span className="muted">/{all.total}</span></div>
          <Meter value={all.share} />
          <div className="note">{all.trying} in progress · {s.days.length} day{s.days.length === 1 ? '' : 's'} practised</div>
          <button className="btn primary" onClick={random}>Random round</button>
        </div>
      </section>

      <div className="tracks">
        {TRACKS.map(t => {
          const c = counts(s, BY_TRACK[t.id])
          return (
            <a key={t.id} className="track" href={href('t', t.id)}>
              <div className="trackhead">
                <h2>{t.title}</h2>
                <span className="note">{c.done}/{c.total}</span>
              </div>
              <p className="muted">{t.blurb}</p>
              <Meter value={c.share} />
            </a>
          )
        })}
      </div>

      <div className="cols">
        <section className="block">
          <div className="blockhead"><h2>Pick up where you left off</h2></div>
          {last.length ? (
            <ul className="plain">
              {last.map(i => (
                <li key={i.id}>
                  <a href={href('q', i.id)}>{i.title}</a> <span className={`note st-${statusOf(s, i.id)}`}>{STATUS_LABEL[statusOf(s, i.id)]}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Nothing yet. Start with Fundamentals, or press Random round.</p>
          )}
        </section>
        <section className="block">
          <div className="blockhead"><h2>Due for another go</h2><span className="note">Done ones, sooner if you were unsure</span></div>
          {due.length ? (
            <ul className="plain">
              {due.slice(0, 5).map(i => (
                <li key={i.id}><a href={href('q', i.id)}>{i.title}</a></li>
              ))}
              {due.length > 5 && <li className="note">and {due.length - 5} more</li>}
            </ul>
          ) : (
            <p className="muted">Nothing due. Rounds you finish come back here after a while.</p>
          )}
        </section>
      </div>

      <section className="block">
        <div className="blockhead"><h2>How to run a 45-minute round</h2></div>
        <ol className="steps">
          {STEPS.map(([n, t, d]) => (
            <li key={n}><b>{t}.</b> <span className="muted">{d}</span></li>
          ))}
        </ol>
        <p className="note">Talk the whole time. State assumptions out loud. When you choose something, say what you gave up.</p>
      </section>
    </main>
  )
}
