# Instructions for AI agents

You are working on **Workbench**, a personal research and build workspace (React + TypeScript + Vite,
no backend yet). Read this file first, then `DESIGN.md` before any UI change and
`docs/ARCHITECTURE.md` before any data change.

## Product in one paragraph

The owner captures thoughts fast, triages them from an Inbox into Ideas, Research, Notes or Tasks,
validates ideas with a 7-factor score and a research worksheet (from the bundled handbook),
promotes good ideas to Projects, and runs projects with tasks (with subtasks), checklists built
from templates or by hand, inspiration boards, an operations record and an activity log. A
Dashboard shows everything at a glance and the Universe shows how records connect. A bundled
handbook (`src/content/handbook.md`) is the Knowledge base. It's a **tool**, not a blog or a plain notes app.

## Commands

```bash
npm run dev       # dev server
npm run build     # tsc -b && vite build. Must pass before you finish.
npm test          # vitest. Must pass before you finish.
npm run typecheck
```

## Hard rules

1. **Follow `DESIGN.md`.** Calm studio theme: warm neutral canvas, white cards, ink accent,
   monochrome charts, a sidebar that follows light/dark, and the 8-colour palette used only for
   identity (project/tag colours, the Universe). No emoji icons (use
   `lucide-react`), no decorative charts. Use the CSS tokens in `src/styles.css`; never hard-code
   colours in components.
2. **All writes go through `src/data/actions.ts`.** Components never call `setState` directly.
   New entity fields need a default in `src/data/factories.ts` (so old saved data still loads).
3. **Relations live on one side** (see ARCHITECTURE). Deleting a record must clean up references;
   follow the pattern in `deleteIdea` / `deleteProject`.
4. **No fake functionality.** Every visible control must work. Don't claim a URL was fetched or
   analysed; the app only stores links.
5. **Destructive actions** use `useFeedback().confirm(...)`, never `window.confirm`.
6. **Never lose user data.** Keep autosave, keep `normaliseData` tolerant of old/partial data, and
   bump `SCHEMA_VERSION` with a migration if you change the shape incompatibly.
7. **Don't edit `src/content/handbook.md` content.** Fix rendering in `src/content/handbook.ts`.
8. Keep dependencies minimal. Ask before adding a large one.
9. Add or update tests in `src/__tests__/` for data, parsing and search logic you change.

## Where things are

| Need to… | Go to |
| --- | --- |
| Add a field to an entity | `src/data/types.ts` → `factories.ts` (default) → UI page |
| Add/rename labels or options | `src/data/meta.ts` |
| Change derived values (scores, filters, lookups, progress, graph) | `src/data/selectors.ts` |
| Add or change a built-in template | `src/data/templates.ts` |
| Charts, progress timeline | `src/components/Charts.tsx`, `ProgressTimeline.tsx` |
| Change persistence | `src/data/store.ts` (`StorageAdapter`) |
| Change search | `src/lib/search.ts` |
| Add a page | `src/pages/*` + route in `src/App.tsx` + `src/components/nav.ts` |
| Shared UI primitives | `src/components/ui.tsx` |
| Global shortcuts, capture, palette | `src/components/Shell.tsx`, `CommandPalette.tsx` |

## Before you say you're done

- `npm run build` and `npm test` pass.
- You exercised the changed flow in the browser (the dev server).
- Light and dark mode both look right, and the layout works at 375px wide.
- Report the files you changed and any remaining limitations.
