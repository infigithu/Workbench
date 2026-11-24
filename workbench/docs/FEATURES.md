# Feature spec

Behaviour that exists today. Keep this file in sync when you change behaviour.

## Global
- **Quick capture**: `C` anywhere, or the Capture buttons. Text + optional type + tags → Inbox.
  A pasted bare URL is auto-typed as Link. `⌘/Ctrl+Enter` saves.
- **Command palette**: `⌘/Ctrl+K` or `/`. Shows recents, create actions and navigation; typing searches
  everything. "New task: <text>" creates a task due today.
- **Go-to shortcuts**: `G` then `H I D R P T J K S`.
- **Autosave**: every change; status in the sidebar footer.
- **Undo**: deleting an inbox item or a task offers Undo in the toast.
- **Recent / Continue**: opening an idea, research entry, project or journal day records it.

## Home
Date + greeting, capture box (Enter saves), Today tasks (+ quick add due today), Ideas in play
(score shown), Active projects (checklist progress), Inbox preview, Coming up (domain renewals
≤ 30 days, reviews ≤ 7 days), Continue, Recent research, Today's journal teaser.

## Inbox
Edit text, change type, add tags inline. Move to **Idea / Research / Note** (creates and opens)
or **Task** (creates, toast with Open). The suggested destination is highlighted. Filter by type.
The first line becomes the title; the remaining lines become body/notes; tags carry over.

## Ideas
- Views: Active, Board (by status), Ranked by score, Recently added, Archived (completed/rejected/on hold), All. Filter by category.
- Detail: title, summary, status, category, score, project, tags.
  - **Overview**: opportunity statement, markdown notes, links.
  - **Validate**: seven 1–5 scores with handbook descriptions, total /35; research worksheet (12 fields); decision gate (3 checks); decision Build / Research more / Reject. Build shows "Start project"; Reject offers "Mark rejected".
  - **Queries & competitors**: query table (intent, volume, difficulty, notes); competitor cards (URL, does well, weakness I can fix).
  - **Research & tasks**: linked research (link existing / create new, pre-linked), idea tasks.
- **Start project** creates a project linked to the idea and carries the idea's research over.

## Research
Quick add: paste a URL or type a title, then Enter. Filter by type, tag and text. Pinned entries come first.
Detail: type, URL (Open), source name, published date, collected date, tags, key takeaways,
markdown findings, observations, links to ideas/projects (picker, can create new ones), and
"From the handbook" back-link when saved from Knowledge. The app does **not** fetch URLs.

## Projects
Views: Active, Renewals & reviews (table), Archived, All.
Detail: status, portfolio decision (with hint), domain (Open), renewal date, next review,
checklist progress, tags. Tabs:
- **Overview**: markdown notes, important links.
- **Ideas, research & tasks**: project tasks (quick add), link/unlink ideas and research.
- **Launch checklist**: A–J from the handbook with per-section progress and a link to the matching module.
- **Operations record**: 16 fields from handbook 10.4.
- **Activity**: automatic entries (created, status changes, checked items, tasks added/done, research linked) plus manual updates.

## Tasks
Views: Today (due ≤ today, includes overdue), Upcoming, No date, Completed, All. Filter by
project. Quick add understands `!high`, `!low`, and a trailing `today` / `tomorrow`. Expand
a row to edit due date, priority, project, notes, or delete it.

## Journal
`/journal/:date`, previous/next day, date picker, "Today". "Use template" inserts the daily
prompts. A sidebar lists past entries. Empty days aren't stored.

## Knowledge
Chapter navigation (Modules 1–10 + intro, how-to, checklist, principles), in-chapter table of
contents, previous/next chapter, and handbook search. Each section has **Save as note**,
**Task**, **Idea** and **Add to project** (saves a note linked to the chosen project).

## Search page
`/search?q=`, type and tag filter chips, snippets, results across all data + handbook.

## Settings
Theme (Light default / Dark / System), data counts and storage size, Export JSON backup,
Import backup (validated, confirm before replacing), Delete all data (confirm), shortcut list.

## Editor (all markdown fields)
Write/Read toggle. `⌘B`, `⌘I`, `⌘E`, `⌘⇧K` link, Tab/Shift+Tab indent, Enter continues
lists and checklists, and Enter on an empty item ends the list. In Read mode, checkboxes are clickable
and update the source. Double-click Read mode to edit.
