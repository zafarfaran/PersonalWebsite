import { BY_TRACK, ITEMS, itemById } from '../content'
import { counts, LEVELS } from '../lib'
import { href } from '../router'
import { resetAll, useStore } from '../store'
import { TRACKS, type Level } from '../types'
import { Meter } from './Home'
import { useState } from 'react'

export function ProgressPage() {
  const s = useStore()
  const [sure, setSure] = useState(false)
  const attempts = ITEMS.flatMap(i => (s.items[i.id]?.attempts ?? []).map(a => ({ ...a, item: i.id }))).sort((a, b) => b.at - a.at)
  const minutes = attempts.reduce((n, a) => n + a.mins, 0)
  const diagrams = Object.values(s.diagrams).filter(d => d.n > 0).length
  const confs = [0, 1, 2, 3].map(c => ITEMS.filter(i => s.items[i.id]?.status === 'done' && (s.items[i.id]?.conf ?? 0) === c).length)

  return (
    <main className="screen">
      <div className="apphead"><a className="back" href={href()}>← Home</a></div>
      <h1 className="title">Progress</h1>

      <div className="stats">
        <div><b>{counts(s, ITEMS).done}</b><span className="note">done</span></div>
        <div><b>{attempts.length}</b><span className="note">timed attempts</span></div>
        <div><b>{Math.round(minutes / 6) / 10}</b><span className="note">hours on the clock</span></div>
        <div><b>{diagrams}</b><span className="note">diagrams</span></div>
        <div><b>{s.days.length}</b><span className="note">days practised</span></div>
      </div>

      <section className="block">
        <div className="blockhead"><h2>By track</h2></div>
        <table className="table">
          <thead><tr><th>Track</th><th>Done</th><th>In progress</th><th /> </tr></thead>
          <tbody>
            {TRACKS.map(t => {
              const c = counts(s, BY_TRACK[t.id])
              return (
                <tr key={t.id}>
                  <td><a href={href('t', t.id)}>{t.title}</a></td>
                  <td>{c.done}/{c.total}</td>
                  <td>{c.trying}</td>
                  <td className="wide"><Meter value={c.share} /></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <div className="cols">
        <section className="block">
          <div className="blockhead"><h2>By level</h2></div>
          <table className="table">
            <tbody>
              {(Object.keys(LEVELS) as Level[]).map(l => {
                const c = counts(s, ITEMS.filter(i => i.level === l))
                return <tr key={l}><td>{LEVELS[l]}</td><td>{c.done}/{c.total}</td><td className="wide"><Meter value={c.share} /></td></tr>
              })}
            </tbody>
          </table>
        </section>
        <section className="block">
          <div className="blockhead"><h2>Confidence on done ones</h2></div>
          <table className="table">
            <tbody>
              {confs.map((n, c) => <tr key={c}><td>{c === 0 ? 'Not rated' : '●'.repeat(c) + '○'.repeat(3 - c)}</td><td>{n}</td></tr>)}
            </tbody>
          </table>
        </section>
      </div>

      <section className="block">
        <div className="blockhead"><h2>Recent attempts</h2></div>
        {attempts.length ? (
          <ul className="plain">
            {attempts.slice(0, 15).map(a => (
              <li key={a.id}>
                <span className="note">{new Date(a.at).toLocaleDateString()}</span> <a href={href('q', a.item)}>{itemById(a.item)?.title ?? a.item}</a> <span className="note">{a.mins} min</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Start the timer on a question and log the attempt when you stop.</p>
        )}
      </section>

      <p>
        <button className="link bad" onClick={() => (sure ? (resetAll(), setSure(false)) : setSure(true))}>
          {sure ? 'Click again to clear all progress and notes (diagrams are kept)' : 'Reset progress'}
        </button>
      </p>
    </main>
  )
}
