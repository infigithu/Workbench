# Workbench

A personal **research and build workspace**. It is not a notes app or a blog: it is a tool for
turning rough thoughts into validated ideas, collecting the evidence behind them, and running the
projects that come out of them.

**Flow:** Think → Capture → Organise → Research → Validate → Build → Revisit.

## What it does

| Area | Purpose |
| --- | --- |
| **Dashboard** | Everything at a glance: counts per category, how each category splits, today's tasks, momentum, active projects on their progress timelines, best ideas, inbox, top tags, what's coming up. |
| **Inbox** | Everything captured lands here first. Triage each item into an Idea, Research entry, Note or Task in one click. |
| **Ideas** | Idea pipeline (Raw → Exploring → Researching → Validated → In progress → On hold → Completed / Rejected). Each idea has a 7-factor opportunity score (out of 35), the research worksheet, search-query and competitor tables, a decision gate, and one-click "Start project". |
| **Research** | One library for research, notes, resources, competitors and snippets. Source URL, takeaways, observations, tags, links to ideas and projects. Pin important entries. |
| **Projects** | Hub per project with an optional icon and colour: progress timeline, notes, links, tasks, research, checklists, inspiration boards, operations record, dates and activity log. |
| **Checklists** | Editable checklists per project or global, built from templates (incl. the handbook's 91-item launch checklist) or by hand. Drag to reorder. |
| **Inspiration** | Moodboards of images, videos, links, notes, colours and code (stored as links). Move pins between project and global boards. |
| **Universe** | A dot graph of projects, ideas, research and boards. See relations and draw your own coloured connections. |
| **Templates** | Built-in and your own templates for checklists, research entries and journal pages. |
| **Tasks** | Today (incl. overdue), Upcoming (by day), No date, Completed, All. Subtasks, quick due dates, priority, project. |
| **Journal** | One entry per day; start from a template (daily log, weekly review, learning log, build log, reflection). |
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
