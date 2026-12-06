# Architecture

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React 18 + TypeScript | Rich interactive app; strict types for the data model |
| Build | Vite 5 | Fast dev server, static output |
| Routing | react-router-dom 6 (`BrowserRouter`) | Clean URLs; host needs SPA fallback |
| Styling | One plain CSS file with tokens (`src/styles.css`) | Small, no build plugins, easy to follow DESIGN.md |
| Block editor | TipTap (`@tiptap/*`, ProseMirror) + `tiptap-markdown` | Write mode. Lazy-loaded. **Markdown stays the stored format** (`body` / `notes` strings); callouts, `==highlight==` and bare video URLs round-trip through custom extensions in `components/editor/extensions.ts`. Pictures are compressed in the browser and stored inline as data URLs (`lib/images.ts`, ~700 KB cap each); previews and search ignore them (`stripEmbeddedImages`). |
| Markdown | `marked` + `DOMPurify` | Render user markdown safely; small built-in highlighter; iframes only for youtube-nocookie.com/embed and player.vimeo.com (sandboxed) |
| Charts, graph | Hand-written SVG/HTML | No chart or graph dependency |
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
    meta.ts            labels, options, score factors, worksheet fields, ops fields, COLORS, ENTITY_COLOR
    templates.ts       built-in checklist/research/journal templates + helpers
    factories.ts       defaults for every entity + normaliseData (load/import safety)
    store.ts           reactive store, autosave, StorageAdapter, save status
    actions.ts         ALL writes (create/update/delete/link/triage/promote/log)
    selectors.ts       pure derived data (scores, task views, reverse relations, tags)
  lib/
    search.ts          global search over data + handbook
    media.ts           image/video URL detection and safe embed URLs
    forceLayout.ts     deterministic force-directed layout for the Universe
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
AppData { version, inbox, ideas, research, projects, tasks, journal,
          checklists, templates, boards, pins, connections, tagMeta, universe, recent[] }
```

| Entity | Key fields |
| --- | --- |
| `InboxItem` | text, kind (thought/idea/task/link/research/reminder), url, tags |
| `Idea` | title, summary, body (md), status, category, opportunity, scores (7 × 1–5 or null), gate (3 checks), worksheet (12 fields), queries[], competitors[], decision, **projectId**, links[] |
| `ResearchItem` | title, kind (research/note/resource/competitor/snippet), url, sourceName, publishedAt, body (md), takeaways, observations, **ideaIds[]**, **projectIds[]**, handbookRef, pinned |
| `Project` | name, description, icon (lucide name or ""), color (palette key or ""), status, portfolio, domain, renewalDate, nextReview, notes (md), ops (16 fields), links[], activity[] |
| `Task` | title, notes, subtasks[{id,text,done}], due (YYYY-MM-DD), priority, done, doneAt, **projectId**, **ideaId** |
| `Checklist` | title, **projectId** (null = global), templateId, items[{id, text, done, section}] |
| `Template` | kind (checklist/research/journal), title, description, body (md), items[{text, section}]. Built-ins live in `templates.ts` with ids `builtin:*` |
| `Board` | title, description, **projectId** (null = global) |
| `Pin` | **boardId**, kind (image/video/link/note/color/code), url, text, caption |
| `Connection` | from/to `{collection: ideas\|research\|projects\|boards, id}`, label, color |
| `tagMeta` | tag → {color, hidden} |
| `universe` | "collection:id" → {x, y} saved dot positions |
| `JournalEntry` | id = date (YYYY-MM-DD), body (md) |

All entities carry `id`, `createdAt`, `updatedAt` (ISO) and `tags` (normalised: lowercase, no `#`, spaces → `-`).

### Relations (stored on one side only)

```
Idea ──projectId──▶ Project
Task ──projectId──▶ Project
Task ──ideaId─────▶ Idea
Research ──ideaIds[]────▶ Idea
Research ──projectIds[]─▶ Project
Checklist ──projectId───▶ Project      (deleted with the project)
Board ──projectId───────▶ Project      (becomes global when the project is deleted)
Pin ──boardId───────────▶ Board        (deleted with the board)
Connection ──from/to────▶ any node     (removed when either end is deleted, with its saved position)
```

Reverse lookups ("research for this idea", "ideas for this project") are computed in
`selectors.ts`. Deletes clean up the foreign keys (`deleteIdea`, `deleteProject`).

Schema v2 (`SCHEMA_VERSION = 2`): `normaliseData` migrates v1 data. A project's old handbook map
`checklist: {"A-1": true}` becomes a `Checklist` from the handbook template with the same items ticked (only when
at least one item was ticked; otherwise the project starts with no checklist and can add one from a template).
Normalising twice never duplicates it. Unknown colours and broken connections are dropped.

Project progress = done items across its checklists + done tasks, over the total (`projectProgress`);
`projectMilestones` feeds the progress timeline. The Universe graph is built by `buildGraph` (pure, tested).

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
