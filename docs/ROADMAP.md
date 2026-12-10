# Roadmap

## Now: v0.1 (done)
Local-first tool with all core areas working: capture, inbox triage, ideas with validation,
research library, projects with checklist/ops/activity, tasks, journal, knowledge base, global
search, export/import.

## v0.2 (done)
Bold theme, Dashboard, project icons and colours, progress timeline, editable checklists with templates
(project and global), research and journal templates, inspiration boards with pins you can move between
boards, Universe graph with drawn connections, tag manager, subtasks, editor toolbar with code highlighting,
callouts and image/video embeds.

## v0.3 (done)
TipTap block editor for all markdown fields (slash menu, callouts, tables, task lists, images),
with Markdown kept as the stored format and round-trip tests.

## Known limitations
- Data lives in one browser. There's no sync between devices, and clearing site data erases it (export backups).
- `localStorage` is limited to roughly 5 MB, which is plenty for text but not for files.
- URLs are stored, not fetched: no automatic titles or summaries (browsers block cross-site fetches without a server).
- No file uploads: images and videos on boards and in notes are **links** only. If the source removes them, they stop showing.
- No calendar sync. Google Calendar was considered and skipped for now (it needs OAuth and a backend).
- Single user; no authentication (not needed while everything stays local).

## Next: database (v0.4)
The UI never touches storage directly. Everything goes through `StorageAdapter` in
`src/data/store.ts` and the actions in `src/data/actions.ts`, so adding a database means:

1. **Pick a backend.** Good fits: Supabase (Postgres + auth), Cloudflare D1 + Workers (matches
   the handbook's hosting advice), or Notion as a mirror (the owner already has a matching Notion
   workspace with Inbox, Ideas, Library, Projects, Tasks and Journal databases).
2. **Keep local-first.** Keep `localStorage` (or IndexedDB) as the instant cache and add a
   sync queue: each action also enqueues `{collection, id, op}`; a worker pushes to the server
   with retries and the item's `updatedAt` as a conflict check. Show per-item sync state.
3. **Tables map 1:1 to collections.** Relations are already stored as foreign keys
   (`projectId`, `ideaId`, `ideaIds[]`, `projectIds[]`), so they become FK columns or join tables.
4. **Secrets server-side only.** Add app auth before deploying with a server.

## Later
- Server-side URL metadata fetch (title, description) with SSRF protection.
- Attachments (screenshots, PDFs, uploaded images/videos) via object storage once there is a backend.
- Calendar: an "Add to Google Calendar" link and .ics export for dated tasks; full sync later.
- Weekly review screen (empty inbox, re-score ideas, check renewals).
- Reminders/notifications for due tasks and domain renewals.
- Import more documents into Knowledge (any Markdown file).
- Optional AI helpers: suggest triage, summarise research, draft opportunity statements.
