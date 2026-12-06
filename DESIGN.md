# Workbench — Design System

This file is the single source of truth for how Workbench looks and behaves.
Any change to the UI must follow it. If something here is wrong, update this
file in the same change.

## 1. Design intent

Workbench is a **working tool** with a **calm, studio look** (v0.3). Warm off-white
canvas, white rounded cards, near-black ink for primary actions and data, and greys
for everything else. Colour is rare and always *means* something (a project, a tag,
a status).

- Content first, but overviews are welcome: the Dashboard shows counts and simple charts.
- Monochrome by default. If a screen looks colourful, something is wrong.
- One obvious primary action per screen (the topbar **Capture** is the global one).
- Colour carries identity, never decoration. Every colour comes from the tokens below.
- Fast to capture, fast to find. Keyboard-friendly everywhere.

The theme is fully token-driven, so it can be toned down later by changing
`src/styles.css` `:root` only (the v0.1 calm palette is in git history).

## 2. Colour

All colours are CSS custom properties in `src/styles.css` (`:root`). Never hard-code
hex values in components (the only exceptions are user data: a pin's hex colour).

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F4F3EF` | `#111110` | App background (also the sidebar and topbar) |
| `--surface` | `#FFFFFF` | `#1B1B19` | Cards, modals, inputs, active nav item |
| `--surface-2` | `#F1F0EB` | `#242421` | Hover, subtle fills, icon circles, toolbars |
| `--border` | `#E6E4DE` | `#2C2B28` | 1px borders and dividers |
| `--border-strong` | `#D3D0C8` | `#3D3C38` | Inputs, dashed empty states |
| `--text` / `--text-2` / `--text-3` | `#1A1A18` / `#51504B` / `#6D6B64` | `#EDECE8` / `#B7B5AE` / `#8F8D86` | Primary / secondary / hints |
| `--accent` | `#1A1A18` (ink) | `#EDECE8` | Primary buttons, selected chips, focus, tab underline |
| `--accent-soft` | `#EAE8E2` | `#2E2D2A` | Soft selection fills |
| `--danger` / `--success` / `--warning` | `#C4231A` / `#12833C` / `#A64B00` | `#F0857A` / `#6FCF8E` / `#E8B25C` | Status text only |
| `--chart-1…5`, `--chart-muted` | ink → light grey | light → dark grey | Chart marks, meters, progress bars, darkest first |
| `--side-*` | follow the theme | | Sidebar text, hover, active (light in light mode, dark in dark mode) |

### Palette (identity colours)

Eight hues in a **fixed, CVD-validated order** (from the dataviz reference palette):
`--c-blue`, `--c-orange`, `--c-aqua`, `--c-yellow`, `--c-magenta`, `--c-green`,
`--c-violet`, `--c-red`. Light and dark each have their own steps. They are used for:

| Use | Rule |
| --- | --- |
| Kind of record | Projects blue · Ideas orange · Research aqua · Inbox yellow · Journal magenta · Tasks green · Boards violet · Checklists red (`ENTITY_COLOR` in `meta.ts`). Used in the Universe graph only; the sidebar and dashboard stay monochrome. |
| Project colour | Optional, picked by the user; tints the project icon, ring and timeline (no card stripes) |
| Tag colour | Optional dot next to a tag |
| Universe links | Optional colour on a drawn connection |
| Charts | Monochrome: `--chart-1` (ink) for the main series, lighter shades for the rest |

Rules: text never wears a palette colour (values and labels stay in text tokens; the
coloured mark sits beside them). Status colours are for state only and always come with
a text label or icon.

Theme: **light is the default**, with Dark and System in Settings.

## 3. Typography

- Font: system stack — `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Inter, sans-serif`.
- Mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- No web fonts (keeps it fast and offline-friendly).

| Role | Size / line-height | Weight |
| --- | --- | --- |
| Dashboard greeting | 32px / 1.25 | 750 |
| Page title | 30px / 1.2 | 700, tracking −0.025em |
| Detail title (editable) | 30px | 750 |
| Section title | 15px / 1.4 | 700 |
| Stat value | 34px | 700, tabular numbers |
| Body | 14px / 1.55 | 400 |
| Reading (editor, handbook) | 16px / 1.7, max-width 72ch | 400 |
| Small / meta | 12.5px / 1.4 | 400–500 |

## 4. Spacing, shape, elevation

- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 48.
- Radius tokens: `--radius-sm` 10px (controls), `--radius` 16px (cards, modals), `--radius-lg` 20px (Universe canvas), `999px` chips and pill links.
- Content sits on **cards** (`.card`: surface, 1px border, `--shadow-sm`). Lists (`.rows`) are cards too.
- `--shadow` is for floating layers and card hover. No coloured stripes on cards.

## 5. Layout

```
┌────────────┬──────────────────────────────────────────┐
│  Sidebar   │ Topbar: ☰ · Workbench / Page · search · Capture │
│  248px     ├──────────────────────────────────────────┤
│  (on bg)   │ Main content (920–1240px, centred)       │
└────────────┴──────────────────────────────────────────┘
```

- Sidebar: sits on `--bg` and follows the theme, 248px. The active item is a white (surface) pill. The hamburger collapses it to a 72px icon rail on desktop (remembered per browser) and opens it as an overlay below 860px. Groups: (top) Dashboard, Inbox, Tasks · **Build** Ideas, Projects, Research, Inspiration, Checklists, Universe · **Write** Journal, Knowledge, Templates · Tags (collapsible, remembers state, manage button) · Settings + save status.
- Capture and search live **only** in the topbar (no duplicates in the sidebar or on the dashboard). The Inbox and Tasks pages have an inline one-line add field instead of a Capture button.
- Main content: 32px padding desktop, 16px mobile. No horizontal page scroll at any width.
- Detail pages: back + "…" menu (secondary and destructive actions) → icon + title → description → 3 properties → tabs → content. Rarely edited fields go in a **Details** tab.

## 6. Components

| Component | Rules |
| --- | --- |
| Button | Variants: `primary` (accent fill), `default` (surface + border), `ghost` (no border), `danger`. Height 32px (28px small). Icon + label; icon-only buttons need `aria-label` and a `title`. |
| Input / Select / Textarea | Surface background, 1px `--border-strong`, 6px radius, 32px height. Focus: 2px accent ring. |
| Chip / Tag | Small pill, `--surface-2` background, `--text-2` text. Selected: ink fill. Filter chips may show a count. |
| Status | Small dot + label. Colour from status, never a big badge. |
| List row | 40–44px min height, divider between rows, hover `--surface-2`. Whole row clickable when it opens something. |
| Tabs | Text tabs with a 2px accent underline on the active tab. |
| Modal | Centred, max 560px, 8px radius, shadow, closes on Esc and overlay click, traps focus. |
| Command palette | ⌘/Ctrl+K. Search input on top, grouped results, ↑/↓ + Enter. |
| Empty state | One sentence plus one action, in a dashed frame (no frame inside cards). No illustrations. |
| Card | `.card`. Dashboard cards have a title row with one quiet link on the right. |
| Stat card | Label + grey icon circle, big count, one line of context, tick `Meter` showing a real ratio. Links to its page. Dashboard only (4 in a row). |
| Dashboard | Greeting → 4 stat cards → Activity (2 cols) + Breakdown donut → Projects (2 cols) + Upcoming → Today · Inbox · Best ideas → Continue (2 cols) + Journal. Card head: title, one-line grey subtitle, one pill link or segmented control on the right. |
| Charts | `components/Charts.tsx`: ActivityChart, Donut, Meter, BarList, StackBar, ColumnChart, Ring. Monochrome shades, labels and values always visible, hover tooltip, hidden table for screen readers, 4px rounded data ends. Donut only for part-to-whole with at most 5 parts, always with a count + % legend. No dual axes, no pies. |
| Progress timeline | Dots on a line, labels alternate above/below; hollow = not started, part-filled = in progress, solid + check = done. Compact variant (no labels) in lists. |
| Project icon | Shown only when set; **no placeholder** when empty. Tile tinted with the project colour. |
| Menu | "…" icon button → dropdown. Keyboard: ↑/↓, Esc. Destructive items last, in red. |
| Switch | For on/off settings (e.g. show tag in sidebar). |
| Editor (Write mode) | Notion-style blocks (`src/components/editor/`). Type `/` for a block menu (text, headings, bullet / numbered / to-do lists, quote, callout, code, table, divider, image, video link). Select text for a floating bar: bold, italic, underline, strike, highlight, code, link. Inside a table a slim row of chips adds or removes rows and columns. No fixed toolbar. |
| Editor (Markdown mode) | The raw textarea with its toolbar (headings, bold, lists, table …). Lossless fallback for anything Write mode doesn't model. |
| Toast | Bottom-centre, auto-dismiss in 3s, used to confirm actions and offer Undo where possible. |

Icons: **lucide-react**, 16px (17px in sidebar), stroke 1.75–2. **No emojis in the UI.**

## 7. Motion

- Short, functional transitions: 120–160ms ease-out for hover, card lift, modal fade and scale (0.98 → 1), switches.
- No looping or decorative animation. Respect `prefers-reduced-motion` (disable transitions).

## 8. Interaction rules

- **Autosave everything.** There is no Save button. The topbar shows `Saving…` / `Saved` / `Save failed`.
- Destructive actions (delete, reset, import-replace) always use the in-app confirm dialog.
- Every visible control must work. No placeholder buttons.
- Shortcuts:
  - `⌘/Ctrl+K` command palette and search
  - `C` quick capture (when not typing)
  - `/` open search
  - `G` then `H/I/T` Dashboard, Inbox, Tasks · `D/P/R/B/L/U` Ideas, Projects, Research, Inspiration, Checklists, Universe · `J/K/M` Journal, Knowledge, Templates · `S` Settings
  - Checklists: `Alt+↑/↓` moves an item, drag the handle to reorder. Universe: Shift-click connects two dots.
  - In the editor: `/` opens the block menu (`↑` `↓` `Enter`, `Esc` closes), `⌘U` underline, `⌘↵` switch to Read, `⌘B` bold, `⌘I` italic, `⌘⇧K` link, `⌘E` inline code, `Tab` / `⇧Tab` indent, `Enter` continues lists.
- Focus states are always visible. All controls are reachable by keyboard.

## 9. Accessibility

- Semantic HTML (`nav`, `main`, `button`, `label`).
- Contrast: body text ≥ 4.5:1 against its background in both modes.
- Never communicate state with colour alone (status always has a text label).
- Touch targets ≥ 32px; ≥ 40px on mobile for primary controls.

## 10. Don'ts

- No colours outside the token table and palette; no rainbow gradients or glows, no coloured card stripes, no rainbow nav icons. (The Universe dot-grid background and the timeline's conic progress fill are the only gradients.)
- No decorative charts: every chart answers a question and links to the data.
- No emoji icons.
- No more than one primary button visible per area.
- No placeholder icons or empty tiles for optional things (e.g. a project without an icon).
- Don't duplicate global actions (Capture, Search) inside pages.
