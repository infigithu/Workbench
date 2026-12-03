# Feature spec

Behaviour that exists today. Keep this file in sync when you change behaviour.

## Global
- **Quick capture**: `C` anywhere, or the Capture buttons. Text + optional type + tags → Inbox.
  A pasted bare URL is auto-typed as Link. `⌘/Ctrl+Enter` saves.
- **Command palette**: `⌘/Ctrl+K` or `/`. Shows recents, create actions and navigation; typing searches
  everything. "New task: <text>" creates a task due today.
- **Go-to shortcuts**: `G` then `H I T D P R B L U J K M S`.
- **Sidebar**: grouped navigation (Build / Write), Tags section that collapses (remembered), shows tag colours, hides
  hidden tags ("N hidden"), and a **Manage tags** button: rename (renaming onto an existing tag merges), colour,
  show/hide in sidebar (switch), delete from every record (confirm).
- **Autosave**: every change; status in the sidebar footer.
- **Undo**: deleting an inbox item or a task offers Undo in the toast.
- **Recent / Continue**: opening an idea, research entry, project, board or journal day records it.
- **Scroll**: every page change starts at the top (hash links scroll to their target).

## Dashboard (`/`)
Greeting with a one-line summary, New idea / New project. Eight KPI tiles (Ideas, Projects, Research, Open tasks,
Checklists, Pins, Inbox, Journal), each with a breakdown line and a link. "Your workspace" stacked bar (records by
category, legend items link to pages). Today's tasks with quick add, Momentum (tasks completed per day, last 14
days). Ideas by status, Projects by status, Research by type. Active projects with compact progress timeline and
ring. Best ideas (by score), Inbox, Top tags (link to search), Continue, Coming up / today's journal.
An empty workspace shows a four-step "Start here" card instead.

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
Quick add: paste a URL or type a title, then Enter. **New entry** opens a template picker (Competitor teardown,
User interview, Market scan, Article or video notes, Tool review, your own, or blank). An entry with empty findings
shows template chips. Filter by type, tag and text. Pinned entries come first.
Detail: type, URL (Open), source name, published date, collected date, tags, key takeaways,
markdown findings, observations, links to ideas/projects (picker, can create new ones), and
"From the handbook" back-link when saved from Knowledge. The app does **not** fetch URLs.

## Projects
List: project cards with icon (only when set), colour stripe, status, progress ring and compact timeline, open
tasks, portfolio. Views: Active, Renewals & reviews (table), Archived, All.
Detail: "…" menu (Add/Change icon and colour, Delete), icon + name, description, Status, Portfolio decision, Tags.
Tabs (URL `?tab=`):
- **Overview**: progress card (ring + timeline of milestones: one dot per checklist section, or per checklist, plus
  Tasks; labels alternate above/below), markdown notes, important links.
- **Tasks & research**: project tasks (quick add), link/unlink ideas and research.
- **Checklists**: any number of checklists, added from a template (handbook launch checklist, MVP launch, idea
  validation, weekly review, content piece, or your own) or blank. Fully editable (see Checklists).
- **Inspiration**: the project's boards (switch, create, delete, open full page).
- **Details**: domain (Open), renewal date, next review, operations record (16 fields).
- **Activity**: automatic entries (created, status, checked items, checklists/boards/tasks added, research linked) and manual updates.
Deleting a project deletes its checklists, keeps its boards as global boards, and unlinks everything else.

## Checklists (`/checklists`)
Global checklists (not tied to a project) plus an overview of every project checklist with progress. A checklist
card: rename inline, progress bar, collapse; items grouped by section (collapsible, done counts, handbook sections
link to the guidance); tick, edit text inline, delete (× or Backspace on an empty item), reorder by drag handle or
`Alt+↑/↓` (an item joins the section it is dropped into); add an item with an optional section. Menu: hide/show
completed, save as template, uncheck all (confirm), delete (confirm, with Undo).

## Templates (`/templates`)
Tabs for Checklist, Research and Journal templates. Built-ins are read-only (Preview, Duplicate, Use); your own are
editable inline (name, description, and items as text where `## ` starts a section, or a markdown body) and can be
deleted. **Use** creates a global checklist, a new research entry, or adds to today's journal.

## Inspiration (`/inspiration`, `/inspiration/:id`)
Moodboards. Gallery of boards with a cover made of up to four visual pins, filter by Global / project. A board has a
name, description and "Belongs to" (global or a project). Pin composer: paste a URL (auto-detected as image, video
— YouTube/Vimeo embed or video file — or link), write a note, pick a colour, or paste code; optional caption. Pins
show in a masonry wall, filterable by kind. Pin menu: Edit, Open link, Copy (notes/code/colours), **Move to board…**
(swap between global and project boards), Delete (with Undo). Media is stored as links only.

## Universe (`/universe`)
A graph of projects (large dots with an orbit ring, project colour), ideas, research and boards (squares). Dashed
lines are existing relations (idea→project, research→idea/project, board→project); solid coloured lines are
connections you draw. Click a dot to focus it (others dim) and open a panel: Open, **Connect to…** (picker), and its
connections (edit label and colour, remove drawn ones). Shift-click (or Shift+Enter) another dot to connect. Drag
dots (positions are saved), drag the background to pan, scroll or +/− to zoom, Fit, Reset layout. Type filters.
**List** view shows every connection as a table (keyboard-friendly alternative).

## Tasks
Views: Today (due ≤ today, includes overdue), Upcoming (grouped by day), No date, Completed, All. Filter by
project. Quick add understands `!high`, `!low`, and a trailing `today` / `tomorrow`; its date follows the view.
Rows show subtask progress, priority flag, due date and project (with icon). Expand a row for: due date with
Today / Tomorrow / Next week / No date buttons, priority (segmented), project, **subtasks** (add, tick, rename,
remove), notes, delete (with Undo).

## Journal
`/journal/:date`, previous/next day, date picker, "Today". An empty day offers template chips (Daily log, Weekly
review, Learning log, Build log, Reflection, plus your own); a written day offers "Insert template" (appends). A
sidebar lists past entries. Empty days aren't stored.

## Knowledge
Chapter navigation (Modules 1–10 + intro, how-to, checklist, principles), in-chapter table of
contents, previous/next chapter, and handbook search. Each section has **Save as note**,
**Task**, **Idea** and **Add to project** (saves a note linked to the chosen project; type a name to create a new
project).

## Search page
`/search?q=`, type and tag filter chips (incl. checklists and boards), snippets, results across all data + handbook.
Toggling a tag chip removes only that exact tag.

## Settings
Theme (Light default / Dark / System), data counts (incl. checklists, boards, pins, connections, templates) and storage size, Export JSON backup,
Import backup (validated, confirm before replacing), Delete all data (confirm), shortcut list.

## Editor (all markdown fields)
Write/Read toggle and a formatting toolbar (H1–H3, bold, italic, strikethrough, ==highlight==, inline code, lists,
checklist, quote, callout, code block, link, image/video URL, table, divider). Read mode renders code blocks with a
language label, syntax colours and Copy; callouts (`> [!NOTE|TIP|IMPORTANT|WARNING|CAUTION]`); a URL alone on a line
becomes an image, YouTube/Vimeo embed (privacy-enhanced) or video player. `⌘B`, `⌘I`, `⌘E`, `⌘⇧K` link, Tab/Shift+Tab indent, Enter continues
lists and checklists, and Enter on an empty item ends the list. In Read mode, checkboxes are clickable
and update the source. Double-click Read mode to edit.
