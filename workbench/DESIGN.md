# Workbench — Design System

This file is the single source of truth for how Workbench looks and behaves.
Any change to the UI must follow it. If something here is wrong, update this
file in the same change.

## 1. Design intent

Workbench is a **working tool**, not a showcase. It should feel like a quiet,
well-organised desk: everything has a place, nothing shouts.

- Content first. Real items (tasks, ideas, research) beat stats, charts and decoration.
- One obvious primary action per screen.
- Calm, neutral and flat. **No gradients, no glass/blur, no neon, no colour themes.**
- Fast to capture, fast to find.
- Keyboard-friendly everywhere.

## 2. Colour

Flat, neutral, warm-grey palette with **one** muted accent. All colours are CSS
custom properties in `src/styles.css` (`:root`). Never hard-code hex values in
components.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#FAFAF9` | `#161615` | App background |
| `--surface` | `#FFFFFF` | `#1E1E1C` | Panels, modals, inputs |
| `--surface-2` | `#F4F4F2` | `#262624` | Hover, sidebar, subtle fills |
| `--border` | `#E7E5E4` | `#33322F` | Default 1px borders and dividers |
| `--border-strong` | `#D6D3D1` | `#44423E` | Inputs, focused containers |
| `--text` | `#1C1917` | `#ECEAE6` | Primary text |
| `--text-2` | `#57534E` | `#B5B1AA` | Secondary text |
| `--text-3` | `#8A847D` | `#86827B` | Hints, metadata, placeholders |
| `--accent` | `#2F5A8A` | `#7FA6D6` | Primary buttons, links, focus ring, active nav |
| `--accent-soft` | `#E8EEF5` | `#24303D` | Active nav background, selected chips |
| `--danger` | `#B42318` | `#F0857A` | Destructive actions, errors |
| `--success` | `#2E7D4F` | `#7CC79A` | Done states, "Saved" |
| `--warning` | `#9A6700` | `#E2B65C` | Overdue, renewals soon |

Status colours are used **only** as small text/dot indicators, never as large fills.

Theme: **light is the default**. A plain dark mode exists in Settings
(Light / Dark / System). There are no other themes.

## 3. Typography

- Font: system stack — `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Inter, sans-serif`.
- Mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`.
- No web fonts (keeps it fast and offline-friendly).

| Role | Size / line-height | Weight |
| --- | --- | --- |
| Page title | 24px / 1.3 | 600 |
| Section title | 15px / 1.4 | 600 |
| Body | 14px / 1.55 | 400 |
| Reading (editor, handbook) | 16px / 1.7, max-width 72ch | 400 |
| Small / meta | 12.5px / 1.4 | 400–500 |

## 4. Spacing, shape, elevation

- Spacing scale (px): 4, 8, 12, 16, 20, 24, 32, 48.
- Radius: `6px` controls, `8px` panels and modals, `999px` chips only.
- Borders: 1px `--border`. Prefer dividers and whitespace over boxed cards.
- Shadows: only on floating layers (modals, palette, menus): `0 8px 24px rgb(0 0 0 / 0.08)`.

## 5. Layout

```
┌────────────┬──────────────────────────────────────────┐
│  Sidebar   │ Topbar: page title · save status · ⌘K    │
│  240px     ├──────────────────────────────────────────┤
│            │ Main content (max-width 1040px, centred) │
└────────────┴──────────────────────────────────────────┘
```

- Sidebar: fixed 240px on desktop. Below 860px it becomes an overlay opened from the topbar menu button.
- Main content: 32px padding desktop, 16px mobile. No horizontal page scroll at any width.
- Detail pages: title row → tabs → content. Properties sit in a compact two-column grid.

## 6. Components

| Component | Rules |
| --- | --- |
| Button | Variants: `primary` (accent fill), `default` (surface + border), `ghost` (no border), `danger`. Height 32px (28px small). Icon + label; icon-only buttons need `aria-label` and a `title`. |
| Input / Select / Textarea | Surface background, 1px `--border-strong`, 6px radius, 32px height. Focus: 2px accent ring. |
| Chip / Tag | Small pill, `--surface-2` background, `--text-2` text. Selected: `--accent-soft` + accent text. |
| Status | Small dot + label. Colour from status, never a big badge. |
| List row | 40–44px min height, divider between rows, hover `--surface-2`. Whole row clickable when it opens something. |
| Tabs | Text tabs with a 2px accent underline on the active tab. |
| Modal | Centred, max 560px, 8px radius, shadow, closes on Esc and overlay click, traps focus. |
| Command palette | ⌘/Ctrl+K. Search input on top, grouped results, ↑/↓ + Enter. |
| Empty state | One sentence plus one action. No illustrations. |
| Toast | Bottom-centre, auto-dismiss in 3s, used to confirm actions and offer Undo where possible. |

Icons: **lucide-react**, 16px (18px in sidebar), stroke 1.75. **No emojis in the UI.**

## 7. Motion

- Only short, functional transitions: 120–160ms ease-out for hover, modal fade and scale (0.98 → 1).
- No decorative animation. Respect `prefers-reduced-motion` (disable transitions).

## 8. Interaction rules

- **Autosave everything.** There is no Save button. The topbar shows `Saving…` / `Saved` / `Save failed`.
- Destructive actions (delete, reset, import-replace) always use the in-app confirm dialog.
- Every visible control must work. No placeholder buttons.
- Shortcuts:
  - `⌘/Ctrl+K` command palette and search
  - `C` quick capture (when not typing)
  - `/` open search
  - `G` then `H/I/D/R/P/T/J/K` go to Home, Inbox, Ideas, Research, Projects, Tasks, Journal, Knowledge
  - In the editor: `⌘B` bold, `⌘I` italic, `⌘⇧K` link, `⌘E` inline code, `Tab` / `⇧Tab` indent, `Enter` continues lists.
- Focus states are always visible. All controls are reachable by keyboard.

## 9. Accessibility

- Semantic HTML (`nav`, `main`, `button`, `label`).
- Contrast: body text ≥ 4.5:1 against its background in both modes.
- Never communicate state with colour alone (status always has a text label).
- Touch targets ≥ 32px; ≥ 40px on mobile for primary controls.

## 10. Don'ts

- No gradients, glass, glows, or coloured section backgrounds.
- No big hero sections, no stat-card grids, no decorative charts.
- No emoji icons.
- No more than one primary button visible per area.
- No new colours outside the token table.
