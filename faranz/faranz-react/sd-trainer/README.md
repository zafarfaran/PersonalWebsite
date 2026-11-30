# System Design Trainer

Source for the system design practice app served at `/system-design/` on faranz.com: 141 interviewer prompts across
fundamentals, product systems, infrastructure and data, ML systems, AI engineering, and quant and trading. Everything
past the prompt (questions to ask, requirements, estimates, API, data model, design, deep dives, trade-offs, failures,
follow-ups, tips) is hidden until revealed. Each question has a timer, status, confidence, notes, links, and an
Excalidraw board.

The website does not build this folder. It serves the built copy in `../public/system-design/`, so rebuild that copy
after changing anything here:

```
npm install
npm run dev          # work on it locally
npm test             # structure of every entry, and every screen renders
npm run build:site   # rebuilds ../public/system-design
```

- `src/types.ts`: the shape of an entry (`Entry` for a design round, `Concept` for a fundamentals topic).
- `src/content/<track>.ts`: the questions. Ids are permanent: progress and diagrams are keyed by them.
- `src/store.ts`: progress, in one localStorage entry that `/account.js` syncs to the signed-in account.
- `src/diagrams.ts`: Excalidraw scenes, kept in IndexedDB and saved to the account through `/files/sysdesign/<id>`
  on the API (`../api/index.ts`), since they are too big for the progress document.
- `src/components/Board.tsx`: the Excalidraw board, loaded only when a board is opened.
