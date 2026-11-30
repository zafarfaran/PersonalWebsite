import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ITEMS } from './content'
import { Home } from './screens/Home'
import { List } from './screens/List'
import { ProgressPage } from './screens/Progress'
import { QuestionPage } from './screens/Question'
import { setStatus, setConf, logAttempt, addLink } from './store'

// Every screen renders without throwing, for every question, with some progress recorded.
describe('screens render', () => {
  it('home, lists and progress', () => {
    setStatus(ITEMS[0].id, 'done'); setConf(ITEMS[0].id, 2); logAttempt(ITEMS[1].id, 30); addLink(ITEMS[1].id, 'https://excalidraw.com/#json=x', '')
    expect(renderToString(<Home />)).toContain('Random round')
    for (const t of ['all', 'fundamentals', 'software', 'infra', 'ml', 'ai', 'quant'] as const) expect(renderToString(<List track={t} />)).toContain('rows')
    expect(renderToString(<List track="all" tag="caching" />)).toContain('caching')
    expect(renderToString(<ProgressPage />)).toContain('By track')
  })
  it('every question page', () => {
    for (const item of ITEMS) {
      const html = renderToString(<QuestionPage item={item} />)
      expect(html, item.id).toContain('Interviewer')
      expect(html, item.id).toContain('Reveal next')
    }
  })
})
