// Themes for the trainers. Each trainer's stylesheet reads its colours from CSS variables on :root; a theme here
// sets <html data-theme="…"> and overrides those variables, so every trainer follows one choice, remembered in
// localStorage and shared between them. With no choice saved, a trainer keeps its own terminal palette.
//
// Included in <head>, before anything paints and without defer: <script src="/theme.js" vite-ignore></script>.
// A link can pick one with ?theme=<id>. Pages can read the current light or dark scheme from <html data-scheme> and listen for 'faranz-theme' on window.
// Every text colour passes WCAG AA (4.5:1) on --bg, --surface and --raised; the high contrast themes go further.
;(() => {
  const KEY = 'faranz-theme'
  const FONTS = {
    inter: 'Inter:wght@400;500;600;700',
    serif: 'Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,700',
    atkinson: 'Atkinson+Hyperlegible:wght@400;700',
  }
  const THEMES = [
    { id: 'terminal', name: 'Terminal', note: 'The original: dark, monospace', scheme: 'dark' },
    { id: 'auto', name: 'Match my device', note: 'Daylight or Midnight, following your system setting' },
    { id: 'daylight', name: 'Daylight', note: 'Clean and bright', scheme: 'light', font: 'inter',
      c: { bg: '#ffffff', surface: '#f6f8fa', raised: '#eaeef2', line: '#d0d7de', text: '#1f2328', muted: '#555f6b', accent: '#0757b8', ink: '#ffffff', good: '#1a7031', bad: '#c0202b', amber: '#8a5c00', blue: '#0757b8', purple: '#7739b8' } },
    { id: 'paper', name: 'Paper', note: 'Warm and bookish, serif type', scheme: 'light', font: 'serif',
      c: { bg: '#f6f1e7', surface: '#fffcf5', raised: '#efe7d8', line: '#ddd2bf', text: '#2a241c', muted: '#5f5546', accent: '#9c4317', ink: '#ffffff', good: '#3b6b16', bad: '#a8271a', amber: '#8a5000', blue: '#245f8a', purple: '#7a3f8c' } },
    { id: 'midnight', name: 'Midnight', note: 'Soft dark, easy on the eyes', scheme: 'dark', font: 'inter',
      c: { bg: '#111318', surface: '#181b22', raised: '#22262f', line: '#313744', text: '#e7e9ef', muted: '#a6adbb', accent: '#8fb6ff', ink: '#0b1020', good: '#82d48e', bad: '#ff8f85', amber: '#ffc46b', blue: '#7cc7e8', purple: '#c9a2ff' } },
    { id: 'contrast-dark', name: 'High contrast dark', note: 'Maximum legibility', scheme: 'dark', font: 'atkinson',
      c: { bg: '#000000', surface: '#0b0b0b', raised: '#1c1c1c', line: '#8a8a8a', text: '#ffffff', muted: '#d4d4d4', accent: '#ffd60a', ink: '#000000', good: '#5df27a', bad: '#ff8585', amber: '#ffb340', blue: '#6cc4ff', purple: '#e0a8ff' } },
    { id: 'contrast-light', name: 'High contrast light', note: 'Maximum legibility', scheme: 'light', font: 'atkinson',
      c: { bg: '#ffffff', surface: '#ffffff', raised: '#ececec', line: '#6b6b6b', text: '#000000', muted: '#2e2e2e', accent: '#0039b3', ink: '#ffffff', good: '#00611c', bad: '#a8001c', amber: '#7a4100', blue: '#0039b3', purple: '#5c1a99' } },
  ]
  const FAMILY = {
    inter: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    serif: "'Source Serif 4', Georgia, 'Times New Roman', serif",
    atkinson: "'Atkinson Hyperlegible', system-ui, sans-serif",
  }

  const css = THEMES.filter(t => t.c)
    .map(({ id, scheme, font, c }) => `
:root[data-theme='${id}'] {
  --bg: ${c.bg}; --surface: ${c.surface}; --raised: ${c.raised}; --line: ${c.line}; --text: ${c.text}; --muted: ${c.muted};
  --accent: ${c.accent}; --accent-ink: ${c.ink}; --good: ${c.good}; --bad: ${c.bad}; --amber: ${c.amber};
  --blue: ${c.blue}; --purple: ${c.purple}; --ui: ${FAMILY[font]}; color-scheme: ${scheme};
}`)
    .join('') + `
:root[data-theme]:not([data-theme='terminal']) body { font-family: var(--ui); font-size: 15px; }
:root[data-theme='paper'] body { font-size: 16px; }
:root[data-theme]:not([data-theme='terminal']) :is(code, pre, kbd, samp) { font-family: var(--mono); }`

  const style = document.createElement('style')
  style.id = 'faranz-themes'
  style.textContent = css
  document.head.append(style)

  const read = () => {
    try {
      return localStorage.getItem(KEY) || 'terminal'
    } catch {
      return 'terminal'
    }
  }
  const dark = matchMedia('(prefers-color-scheme: dark)')
  const resolve = id => (id === 'auto' ? (dark.matches ? 'midnight' : 'daylight') : THEMES.some(t => t.id === id && t.id !== 'auto') ? id : 'terminal')
  const loaded = new Set()
  const loadFont = font => {
    if (!font || loaded.has(font)) return
    loaded.add(font)
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${FONTS[font]}&display=swap`
    document.head.append(link)
  }

  // ?theme=paper in a link picks a theme and remembers it
  const asked = new URLSearchParams(location.search).get('theme')
  if (asked && THEMES.some(t => t.id === asked)) {
    try {
      localStorage.setItem(KEY, asked)
    } catch {
      // storage blocked: used for this page only
    }
  }
  let choice = (asked && THEMES.some(t => t.id === asked) && asked) || read()
  const apply = () => {
    const theme = THEMES.find(t => t.id === resolve(choice))
    const root = document.documentElement
    if (theme.id === 'terminal') root.removeAttribute('data-theme')
    else root.dataset.theme = theme.id
    root.dataset.scheme = theme.scheme
    loadFont(theme.font)
    window.dispatchEvent(new CustomEvent('faranz-theme', { detail: { theme: theme.id, scheme: theme.scheme } }))
  }
  apply()
  dark.addEventListener('change', () => choice === 'auto' && apply())
  // another trainer open in another tab changed it
  window.addEventListener('storage', e => e.key === KEY && ((choice = read()), apply(), render()))

  const set = id => {
    choice = id
    try {
      id === 'terminal' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, id)
    } catch {
      // storage blocked: the theme still applies until the page is left
    }
    apply()
    render()
  }

  // The picker: a button in the bottom left corner (sign-in sits bottom right). Its colours come from the page.
  const host = document.createElement('div')
  const root = host.attachShadow({ mode: 'open' })
  let open = false
  const swatch = t => {
    const c = t.c ?? (t.id === 'auto' ? null : { bg: '#14130d', accent: '#fabd2f', text: '#ebdbb2' })
    if (!c) return `<span class="sw split"><i style="background:#ffffff"></i><i style="background:#111318"></i></span>`
    return `<span class="sw" style="background:${c.bg};border-color:${c.line ?? '#343024'}"><b style="color:${c.text}">Aa</b><i style="background:${c.accent}"></i></span>`
  }
  function render() {
    if (!host.isConnected) return
    root.innerHTML = `<style>
      :host { position: fixed; left: 12px; bottom: 12px; z-index: 1000; font: 12px/1.4 var(--ui, 'JetBrains Mono', ui-monospace, monospace); color: var(--text, #ebdbb2); }
      button { font: inherit; color: inherit; cursor: pointer; }
      .pill, .panel { background: var(--surface, #14130d); border: 1px solid var(--line, #343024); border-radius: 8px; box-shadow: 0 8px 24px -12px rgba(0, 0, 0, .45); }
      .pill { display: flex; align-items: center; gap: 6px; padding: 6px 10px; }
      .pill:hover, .opt:hover { border-color: var(--muted, #a89984); }
      .panel { position: absolute; left: 0; bottom: 40px; width: 270px; max-height: calc(100vh - 70px); overflow: auto; padding: 8px; display: grid; gap: 4px; }
      .panel h2 { font-size: 12px; font-weight: 600; margin: 4px 6px 6px; color: var(--muted, #a89984); }
      .opt { display: flex; align-items: center; gap: 10px; text-align: left; background: none; border: 1px solid transparent; border-radius: 6px; padding: 6px; }
      .opt[aria-checked='true'] { border-color: var(--accent, #fabd2f); background: var(--raised, #1f1d14); }
      .opt span:last-child { display: grid; }
      .opt small { color: var(--muted, #a89984); }
      .sw { flex: none; width: 34px; height: 26px; border-radius: 5px; border: 1px solid; display: flex; align-items: center; justify-content: center; gap: 3px; overflow: hidden; }
      .sw b { font: 600 11px/1 system-ui, sans-serif; }
      .sw i { width: 6px; height: 6px; border-radius: 50%; }
      .sw.split { border-color: var(--line, #343024); gap: 0; }
      .sw.split i { width: 50%; height: 100%; border-radius: 0; }
      :focus-visible { outline: 2px solid var(--accent, #fabd2f); outline-offset: 2px; }
    </style>
    ${open ? `<div class="panel" role="radiogroup" aria-label="Theme"><h2>Theme</h2>${THEMES.map(t => `
      <button class="opt" role="radio" aria-checked="${t.id === choice}" data-id="${t.id}">${swatch(t)}<span>${t.name}<small>${t.note}</small></span></button>`).join('')}
    </div>` : ''}
    <button class="pill" id="pill" aria-expanded="${open}" title="Change the theme"><span aria-hidden="true">◐</span>Theme</button>`
    root.getElementById('pill').onclick = () => ((open = !open), render(), open && root.querySelector('[aria-checked="true"]')?.focus())
    root.querySelectorAll('.opt').forEach(b => (b.onclick = () => set(b.dataset.id)))
  }
  document.addEventListener('click', e => open && !e.composedPath().includes(host) && ((open = false), render()))
  document.addEventListener('keydown', e => open && e.key === 'Escape' && ((open = false), render(), root.getElementById('pill')?.focus()))

  const start = () => {
    document.body.append(host)
    render()
  }
  document.body ? start() : document.addEventListener('DOMContentLoaded', start)
})()
