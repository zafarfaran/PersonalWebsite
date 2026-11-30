import { describe, expect, it } from 'vitest'
import { BY_TRACK, ITEMS } from './content'
import { isConcept, type Concept, type Entry, type TrackId } from './types'

const between = (list: unknown, lo: number, hi: number) => Array.isArray(list) && list.length >= lo && list.length <= hi
const filled = (list: string[]) => list.every(s => typeof s === 'string' && s.trim().length > 3)

describe('question bank', () => {
  it('has unique ids that start with their track', () => {
    const ids = ITEMS.map(i => i.id)
    expect(new Set(ids).size, 'duplicate ids').toBe(ids.length)
    for (const [track, items] of Object.entries(BY_TRACK) as [TrackId, typeof ITEMS][])
      for (const i of items) {
        expect(i.track, i.id).toBe(track)
        expect(i.id, i.id).toMatch(new RegExp(`^${track}-[a-z0-9-]+$`))
      }
  })

  for (const item of ITEMS)
    it(item.id, () => {
      expect(item.title.length).toBeGreaterThan(3)
      expect(['core', 'medium', 'hard']).toContain(item.level)
      expect(between(item.tags, 1, 8), 'tags').toBe(true)
      expect(item.tags.every(t => t === t.toLowerCase()), 'lowercase tags').toBe(true)
      expect(item.prompt.length, 'prompt').toBeGreaterThan(40)
      if (isConcept(item)) {
        const c = item as Concept
        expect(between(c.explain, 3, 6), 'explain').toBe(true)
        expect(between(c.whenToUse, 3, 6), 'whenToUse').toBe(true)
        expect(between(c.numbers, 0, 6), 'numbers').toBe(true)
        expect(between(c.tradeoffs, 3, 6), 'tradeoffs').toBe(true)
        expect(between(c.pitfalls, 2, 5), 'pitfalls').toBe(true)
        expect(between(c.followUps, 3, 6), 'followUps').toBe(true)
        for (const k of ['explain', 'whenToUse', 'numbers', 'tradeoffs', 'pitfalls', 'followUps'] as const) expect(filled(c[k]), k).toBe(true)
        expect(c.followUps.every(f => f.includes(' → ')), 'followUps need " → "').toBe(true)
      } else {
        const e = item as Entry
        const sizes: [keyof Entry, number, number][] = [
          ['clarify', 4, 8], ['functional', 3, 7], ['nonFunctional', 3, 7], ['estimates', 2, 6], ['api', 2, 8],
          ['data', 2, 8], ['architecture', 4, 10], ['tradeoffs', 3, 6], ['failures', 3, 6], ['followUps', 3, 6], ['tips', 3, 6],
        ]
        for (const [k, lo, hi] of sizes) {
          expect(between(e[k], lo, hi), `${String(k)} should have ${lo} to ${hi}`).toBe(true)
          expect(filled(e[k] as string[]), String(k)).toBe(true)
        }
        expect(between(e.deepDives, 2, 4), 'deepDives').toBe(true)
        for (const d of e.deepDives) expect(d.title.length > 3 && between(d.points, 2, 8) && filled(d.points), `dive ${d.title}`).toBe(true)
        expect(e.followUps.every(f => f.includes(' → ')), 'followUps need " → "').toBe(true)
      }
    })
})
