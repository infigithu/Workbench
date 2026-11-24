# Architecture

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 18 + TypeScript | Rich interactive app; strict types for the data model |
| Build | Vite 5 | Fast dev server, static output |
| Routing | react-router-dom 6 (`BrowserRouter`) | Clean URLs; host needs SPA fallback |
| Styling | One plain CSS file with tokens (`src/styles.css`) | Small, no build plugins, easy to follow DESIGN.md |
| Markdown | `marked` + `DOMPurify` | Render user markdown safely |
| Icons | `lucide-react` | Consistent stroke icons |
| Tests | `vitest` | Same config as Vite |
| Storage | `localStorage` via a `StorageAdapter` | No backend yet; swappable later |

## Folder map

```
src/
  main.tsx             entry: theme, router, styles
  App.tsx              routes
  styles.css           all styles + design tokens
  content/
    handbook.md        the Micro-Tool Website Handbook, verbatim
    handbook.ts        parser: chapters → sections, Pandoc tables → GFM, master checklist
  data/
    types.ts           entity types (source of truth for the data model)
    meta.ts            labels, options, score factors, worksheet fields, ops fields
    factories.ts       defaults for every entity + normaliseData (load/import safety)
    store.ts           reactive store, autosave, StorageAdapter, save status
    actions.ts         ALL writes (create/update/delete/link/triage/promote/log)
    selectors.ts       pure derived data (scores, task views, reverse relations, tags)
  lib/
    search.ts          global search over data + handbook
    markdown.ts        render + toggle task checkboxes
    theme.ts           light/dark/system
    utils.ts           ids, dates, urls, slugify, excerpt
  components/          Shell (sidebar/topbar/shortcuts/capture), CommandPalette, Modal,
                       feedback (confirm + toasts), Markdown editor/view, TagInput,
                       LinkList, Picker, TaskRow, ui primitives, nav
  pages/               one file per screen; shared.tsx has detail-page helpers
  __tests__/           vitest unit tests
```

## Data model

One `AppData` object holds every collection as a map `id → entity`:

```
AppData { version, inbox, ideas, research, projects, tasks, journal, recent[] }
```

| Entity | Key fields |
| --- | --- |
| `InboxItem` | text, kind (thought/idea/task/link/research/reminder), url, tags |
| `Idea` | title, summary, body (md), status, category, opportunity, scores (7 × 1–5 or null), gate (3 checks), worksheet (12 fields), queries[], competitors[], decision, **projectId**, links[] |
| `ResearchItem` | title, kind (research/note/resource/competitor/snippet), url, sourceName, publishedAt, body (md), takeaways, observations, **ideaIds[]**, **projectIds[]**, handbookRef, pinned |
| `Project` | name, description, status, portfolio (grow/maintain/experiment/retire), domain, renewalDate, nextReview, notes (md), checklist {"A-1": true…}, ops (16 fields), links[], activity[] |
| `Task` | title, notes, due (YYYY-MM-DD), priority, done, doneAt, **projectId**, **ideaId** |
| `JournalEntry` | id = date (YYYY-MM-DD), body (md) |

All entities carry `id`, `createdAt`, `updatedAt` (ISO) and `tags` (normalised: lowercase, no `#`, spaces → `-`).

### Relations (stored on one side only)

```
Idea ──projectId──▶ Project
Task ──projectId──▶ Project
Task ──ideaId─────▶ Idea
Research ──ideaIds[]────▶ Idea
Research ──projectIds[]─▶ Project
```

Reverse lookups ("research for this idea", "ideas for this project") are computed in
`selectors.ts`. Deletes clean up the foreign keys (`deleteIdea`, `deleteProject`).

`promoteIdeaToProject` creates a project, sets `idea.projectId`, sets the decision to Build and
the status to In progress, and also links the idea's research to the new project.

## Data flow

```
UI event ─▶ actions.ts ─▶ store.setState(fn) ─▶ listeners re-render (useAppData)
                                     └──▶ debounce 300ms ─▶ adapter.save(state)
```

- `useAppData()` returns the whole immutable snapshot (`useSyncExternalStore`). Components
  derive lists with `useMemo`. This is fine at personal scale (thousands of records).
- Save status (`Saving…` / `Saved` / `Save failed`) is shown in the sidebar footer.
- A `storage` event listener reloads data when another tab writes, so two tabs don't fight.
- Unreadable stored data is copied to `workbench:data:corrupt:<ts>` instead of being discarded.

## Handbook pipeline

`handbook.md` is Pandoc-style Markdown. `handbook.ts`:
1. Leaves fenced code untouched.
2. Converts Pandoc simple/multiline tables into GFM pipe tables.
3. Normalises `---`/`--` to em/en dashes in prose (not in table delimiter rows).
4. Splits on `#` into 14 chapters (Introduction, How to use, Modules 1–10, Master checklist,
   Final principles) and on `##` into sections with slug ids.
5. Extracts the master checklist A–J (91 items) used by project checklists, keyed `A-1`…`J-8`.

Section refs use `chapterSlug#sectionId`, e.g. `module-1#17-evaluate-the-opportunity`.

## Search

`lib/search.ts` builds documents from every collection plus handbook sections and does an
AND-token match with weights (title > body), a small boost for user data, and recency as a
tie-break. Query syntax: words, `#tag`, `type:idea|research|project|task|journal|inbox|handbook`.
