// Built-in templates. They are read-only; user templates live in AppData.templates
// and use the same shape (see Template in types.ts).
import type { Template, TemplateKind } from "./types";
import { CHECKLIST } from "../content/handbook";

export const HANDBOOK_TEMPLATE_ID = "builtin:handbook-launch";

/** Section label used by handbook checklist items, e.g. "A. Product and user value". */
export const handbookSectionLabel = (letter: string, title: string) => `${letter}. ${title}`;

/** Handbook chapter to link from a handbook checklist section. */
export function handbookChapterFor(section: string): string {
  return CHECKLIST.find((s) => handbookSectionLabel(s.letter, s.title) === section)?.chapter ?? "";
}

type Builtin = Omit<Template, "createdAt" | "updatedAt" | "tags"> & { builtIn: true };

const builtin = (id: string, kind: TemplateKind, title: string, description: string, body = "", items: { text: string; section: string }[] = []): Builtin => ({
  id: `builtin:${id}`,
  kind,
  title,
  description,
  body,
  items,
  builtIn: true,
});

const list = (section: string, ...texts: string[]) => texts.map((text) => ({ text, section }));

export const BUILTIN_TEMPLATES: Builtin[] = [
  // ---------- checklists ----------
  {
    ...builtin(
      "handbook-launch",
      "checklist",
      "Launch checklist (handbook)",
      "The master checklist A–J from the handbook. Use it before launch and in reviews.",
    ),
    id: HANDBOOK_TEMPLATE_ID,
    items: CHECKLIST.flatMap((s) => s.items.map((i) => ({ text: i.label, section: handbookSectionLabel(s.letter, s.title) }))),
  },
  builtin("mvp", "checklist", "MVP launch", "A short path from working prototype to first users.", "", [
    ...list("Build", "Core flow works end to end", "Empty, loading and error states", "Works on a phone (375px)", "Basic analytics in place"),
    ...list("Ship", "Domain and HTTPS", "Title, description and share image", "Privacy note written", "Deploy from main"),
    ...list("Learn", "Share with 5 real users", "Write down what confused them", "Pick the one thing to fix next"),
  ]),
  builtin("validate", "checklist", "Idea validation", "Check an idea is worth building before you start.", "", [
    ...list("Problem", "Name the user and the task", "Find 3 places people ask for this", "Note current workarounds"),
    ...list("Market", "List the top 5 competitors", "Find one weakness I can fix", "Estimate search demand"),
    ...list("Decision", "Score the idea", "Decide: build, research more or reject"),
  ]),
  builtin("weekly", "checklist", "Weekly review", "A global routine to keep everything tidy.", "", [
    ...list("Clear", "Inbox to zero", "Close or reschedule overdue tasks"),
    ...list("Reflect", "Read this week's journal", "Re-score ideas that changed"),
    ...list("Plan", "Check renewals and reviews", "Pick 3 priorities for next week"),
  ]),
  builtin("content", "checklist", "Content piece", "Research, write and publish an article or video.", "", [
    ...list("Prepare", "Define the reader and the question", "Collect sources", "Outline"),
    ...list("Make", "First draft", "Edit for clarity", "Add images or examples"),
    ...list("Publish", "Title and description", "Publish and share", "Note results after a week"),
  ]),

  // ---------- research ----------
  builtin(
    "competitor",
    "research",
    "Competitor teardown",
    "What a competitor does well and where it falls short.",
    `## Snapshot
- **Product:**
- **Audience:**
- **Pricing:**

## What it does well
-

## Weaknesses I can fix
-

## Screens and flows worth noting
-

## Verdict
`,
  ),
  builtin(
    "interview",
    "research",
    "User interview",
    "Notes from a conversation with a potential user.",
    `## Who
- **Role / context:**
- **Date:**

## Their current workflow
-

## Pains (in their words)
>

## What they tried
-

## Signals
- [ ] Would use it
- [ ] Would pay for it
- [ ] Would tell others

## Follow-ups
-
`,
  ),
  builtin(
    "market",
    "research",
    "Market scan",
    "Demand, players and trends for a space.",
    `## Question
What am I trying to learn?

## Demand signals
| Signal | Source | Strength |
| --- | --- | --- |
|  |  |  |

## Players
-

## Trends
-

## So what?
`,
  ),
  builtin(
    "source",
    "research",
    "Article or video notes",
    "Summarise a source and what it means for you.",
    `## Summary
In one paragraph:

## Key quotes
>

## Ideas it sparked
-

## Apply to
- [ ]
`,
  ),
  builtin(
    "tool",
    "research",
    "Tool review",
    "Evaluate a tool, library or service.",
    `## What it is

## Try it
\`\`\`bash
# install / run
\`\`\`

## Pros
-

## Cons
-

## Use it for
`,
  ),

  // ---------- journal ----------
  builtin(
    "daily",
    "journal",
    "Daily log",
    "Worked on, learned, ideas, observations, explore later.",
    `## What I worked on
-

## What I learned
-

## Ideas that came to mind
-

## Observations
-

## Explore later
-
`,
  ),
  builtin(
    "weekly-review",
    "journal",
    "Weekly review",
    "Look back on the week and set the next one.",
    `## Wins
-

## What didn't go well
-

## Lessons
-

## Next week's top 3
1.
2.
3.
`,
  ),
  builtin(
    "learning",
    "journal",
    "Learning log",
    "Capture something you learned and how to use it.",
    `## Topic

## What I learned
-

## Example
\`\`\`
\`\`\`

## Where I'll use it
-
`,
  ),
  builtin(
    "build",
    "journal",
    "Build log",
    "A dev diary: progress, blockers, decisions.",
    `## Shipped
- [ ]

## Blockers
-

## Decisions
> **Decision:**
> **Why:**

## Tomorrow
-
`,
  ),
  builtin(
    "reflection",
    "journal",
    "Reflection",
    "A slower, open-ended entry.",
    `## How do I feel about my work right now?

## What gave me energy?

## What drained it?

## One thing to change
`,
  ),
];

export type AnyTemplate = Template | Builtin;

export function isBuiltin(t: AnyTemplate): t is Builtin {
  return "builtIn" in t && t.builtIn;
}

/** Built-in and user templates of one kind, built-ins first. */
export function templatesOf(user: Record<string, Template>, kind: TemplateKind): AnyTemplate[] {
  return [
    ...BUILTIN_TEMPLATES.filter((t) => t.kind === kind),
    ...Object.values(user)
      .filter((t) => t.kind === kind)
      .sort((a, b) => a.title.localeCompare(b.title)),
  ];
}

export function findTemplate(user: Record<string, Template>, id: string): AnyTemplate | undefined {
  return BUILTIN_TEMPLATES.find((t) => t.id === id) ?? user[id];
}

/** Checklist items <-> editable text: "## Section" lines start a section, other lines are items. */
export function itemsToText(items: Template["items"]): string {
  let current = "";
  const out: string[] = [];
  for (const i of items) {
    if (i.section !== current) {
      if (out.length) out.push("");
      if (i.section) out.push(`## ${i.section}`);
      current = i.section;
    }
    out.push(i.text);
  }
  return out.join("\n");
}

export function textToItems(text: string): Template["items"] {
  let section = "";
  const items: Template["items"] = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const h = line.match(/^#{1,6}\s+(.*)$/);
    if (h) section = h[1].trim();
    else items.push({ text: line.replace(/^[-*]\s+(\[[ xX]\]\s+)?/, ""), section });
  }
  return items;
}

