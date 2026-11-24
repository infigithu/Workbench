# Workbench

A personal **research and build workspace**. It is not a notes app or a blog: it is a tool for
turning rough thoughts into validated ideas, collecting the evidence behind them, and running the
projects that come out of them.

**Flow:** Think → Capture → Organise → Research → Validate → Build → Revisit.

## What it does

| Area | Purpose |
| --- | --- |
| **Home** | Daily start page: capture box, today's tasks, inbox, ideas in play, active projects, renewals coming up, "continue where you left off", today's journal. |
| **Inbox** | Everything captured lands here first. Triage each item into an Idea, Research entry, Note or Task in one click. |
| **Ideas** | Idea pipeline (Raw → Exploring → Researching → Validated → In progress → On hold → Completed / Rejected). Each idea has a 7-factor opportunity score (out of 35), the research worksheet, search-query and competitor tables, a decision gate, and one-click "Start project". |
| **Research** | One library for research, notes, resources, competitors and snippets. Source URL, takeaways, observations, tags, links to ideas and projects. Pin important entries. |
| **Projects** | Hub per project: notes, links, linked ideas/research/tasks, the 91-item launch checklist (A–J), the operations record, domain renewal and review dates, and an activity log. |
| **Tasks** | Today (incl. overdue), Upcoming, No date, Completed, All. Priority, due date, project. |
| **Journal** | One entry per day with prompts; browse by date. |
| **Knowledge** | The Micro-Tool Website Handbook, full text, navigable by module and searchable. Any section can be saved as a note, turned into a task or idea, or added to a project. |
| **Search** | ⌘K palette and a full search page across everything, including the handbook. Supports `#tag` and `type:idea`. |

## Run it

Requires Node.js 20+ (tested on 24).

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build to dist/
npm run preview    # serve dist/
npm test           # unit tests (vitest)
```

## Data

There is **no database yet**. Data is stored in the browser's `localStorage` under
`workbench:data` and saves automatically (300 ms debounce). Use **Settings → Export backup**
regularly. A database is the next milestone; the storage layer is designed to be swapped
(see `docs/ROADMAP.md`).

## Deploy

It's a static single-page app. Build and host `dist/` anywhere (Cloudflare Pages, Netlify,
Vercel). Configure the host to serve `index.html` for unknown paths (SPA fallback) because the
app uses clean URLs like `/ideas/123`.

## Docs

- `DESIGN.md`: design system and UI rules (read before changing UI)
- `AGENTS.md`: instructions for AI coding agents working on this repo
- `docs/ARCHITECTURE.md`: code structure, data model, data flow
- `docs/FEATURES.md`: feature spec and behaviour details
- `docs/ROADMAP.md`: what's next, including the database plan
