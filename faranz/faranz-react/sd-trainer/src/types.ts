// The shape of the question bank. One file per track in src/content/, each exporting `Entry[]`.
//
// Every entry opens with the interviewer's prompt, which is always shown. Everything else is hidden until the
// learner reveals it, one section at a time, in the order the sections appear in a real round.

export type TrackId = 'fundamentals' | 'software' | 'infra' | 'ml' | 'ai' | 'quant'

export type Level = 'core' | 'medium' | 'hard'

/** A heading and the points under it, for deep dives and other free-form sections. */
export interface Dive {
  title: string
  points: string[]
}

export interface Entry {
  /** `<track>-<slug>`, lowercase and dashes. Never reuse or rename one: progress and diagrams are keyed by it. */
  id: string
  track: TrackId
  title: string
  level: Level
  /** Short lowercase topics for search and filtering, e.g. ['caching', 'fan-out', 'realtime']. */
  tags: string[]
  /** Where this is known to be asked, when it is notably common there. Optional. */
  askedAt?: string[]

  /** What the interviewer says to open the round, in their voice. 2 to 5 sentences. Always visible. */
  prompt: string

  // ---- hidden until revealed, in this order ----

  /** Questions the candidate should ask first. 4 to 8. */
  clarify: string[]
  /** What the system must do. 3 to 7. */
  functional: string[]
  /** Scale, latency, availability, consistency, cost, privacy. 3 to 7. */
  nonFunctional: string[]
  /** Back-of-envelope numbers with the working shown, e.g. "100M DAU × 10 reads/day ≈ 12k reads/s average, ~3x at peak". 2 to 6. */
  estimates: string[]
  /** Main endpoints, events or interfaces, one per line, e.g. "POST /v1/urls {longUrl} → {code}". 2 to 8. */
  api: string[]
  /** Main entities, tables, indexes, storage choice and why. 2 to 8. */
  data: string[]
  /** The high-level design as a walk through the components and the main flows. 4 to 10. */
  architecture: string[]
  /** The two to four hardest parts, each explained properly. */
  deepDives: Dive[]
  /** Decisions with real alternatives: "X over Y because …; pick Y if …". 3 to 6. */
  tradeoffs: string[]
  /** What breaks and how the design copes: failures, hot spots, abuse, bad data. 3 to 6. */
  failures: string[]
  /** Curveballs the interviewer throws in the last 15 minutes, each with a one-line answer after " → ". 3 to 6. */
  followUps: string[]
  /** How to do well in this specific round: what interviewers look for, common mistakes. 3 to 6. */
  tips: string[]
}

/** A fundamentals entry teaches one building block and is quizzed in interview style rather than designed. */
export interface Concept {
  id: string
  track: 'fundamentals'
  title: string
  level: Level
  tags: string[]
  /** An interviewer-style question about the concept. Always visible. */
  prompt: string

  // ---- hidden until revealed ----

  /** What it is and how it works, in plain words. 3 to 6 points. */
  explain: string[]
  /** When to reach for it, and when not to. 3 to 6. */
  whenToUse: string[]
  /** Numbers worth remembering, with units. 0 to 6. */
  numbers: string[]
  /** The options and how to choose between them. 3 to 6. */
  tradeoffs: string[]
  /** Mistakes candidates make. 2 to 5. */
  pitfalls: string[]
  /** Follow-up questions with a one-line answer after " → ". 3 to 6. */
  followUps: string[]
}

export type Item = Entry | Concept

export const isConcept = (item: Item): item is Concept => 'explain' in item

export interface Track {
  id: TrackId
  title: string
  blurb: string
}

export const TRACKS: Track[] = [
  { id: 'fundamentals', title: 'Fundamentals', blurb: 'The building blocks every design is made of: caching, sharding, queues, consistency and the numbers to know.' },
  { id: 'software', title: 'Product systems', blurb: 'The classic rounds: feeds, chat, URL shorteners, booking, payments, collaborative editing.' },
  { id: 'infra', title: 'Infrastructure and data', blurb: 'The systems underneath: key-value stores, queues, schedulers, logging, metrics, data pipelines.' },
  { id: 'ml', title: 'ML systems', blurb: 'Recommendation, ranking, fraud, ads and forecasting, plus the platforms: feature stores, training, serving, experiments.' },
  { id: 'ai', title: 'AI engineering', blurb: 'LLM products and platforms: RAG, agents, evals, inference serving, guardrails, gateways.' },
  { id: 'quant', title: 'Quant and trading', blurb: 'Exchanges, market data, order management, risk, backtesting and low-latency infrastructure.' },
]
