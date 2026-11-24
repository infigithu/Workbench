// Read-only helpers that derive values from AppData. Pure functions, easy to test.
import type { AppData, CollectionKey, ID, Idea, Project, ResearchItem, Task } from "./types";
import { SCORE_FACTORS } from "./meta";
import { daysUntil, excerpt, formatDay, todayKey } from "../lib/utils";
import { CHECKLIST } from "../content/handbook";

export function scoreTotal(idea: Idea): { total: number; scored: number; max: number } {
  let total = 0;
  let scored = 0;
  for (const f of SCORE_FACTORS) {
    const v = idea.scores[f.key];
    if (typeof v === "number") {
      total += v;
      scored += 1;
    }
  }
  return { total, scored, max: SCORE_FACTORS.length * 5 };
}

export function checklistProgress(project: Project): { done: number; total: number } {
  const total = CHECKLIST.reduce((n, s) => n + s.items.length, 0);
  const done = CHECKLIST.reduce((n, s) => n + s.items.filter((i) => project.checklist[i.key]).length, 0);
  return { done, total };
}

export const byUpdated = <T extends { updatedAt: string }>(a: T, b: T) => b.updatedAt.localeCompare(a.updatedAt);

export function researchForIdea(d: AppData, ideaId: ID): ResearchItem[] {
  return Object.values(d.research).filter((r) => r.ideaIds.includes(ideaId)).sort(byUpdated);
}

export function researchForProject(d: AppData, projectId: ID): ResearchItem[] {
  return Object.values(d.research).filter((r) => r.projectIds.includes(projectId)).sort(byUpdated);
}

export function ideasForProject(d: AppData, projectId: ID): Idea[] {
  return Object.values(d.ideas).filter((i) => i.projectId === projectId).sort(byUpdated);
}

export function tasksFor(d: AppData, ref: { projectId?: ID; ideaId?: ID }): Task[] {
  return Object.values(d.tasks)
    .filter((t) => (ref.projectId ? t.projectId === ref.projectId : true) && (ref.ideaId ? t.ideaId === ref.ideaId : true))
    .sort(sortTasks);
}

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 } as const;

/** Open first, then by due date (no date last), then priority. */
export function sortTasks(a: Task, b: Task): number {
  if (a.done !== b.done) return a.done ? 1 : -1;
  if (a.done && b.done) return b.doneAt.localeCompare(a.doneAt);
  if (a.due !== b.due) {
    if (!a.due) return 1;
    if (!b.due) return -1;
    return a.due.localeCompare(b.due);
  }
  return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
}

export type TaskView = "today" | "upcoming" | "someday" | "done" | "all";

export function filterTasks(tasks: Task[], view: TaskView): Task[] {
  const today = todayKey();
  const list = tasks.filter((t) => {
    switch (view) {
      case "today":
        return !t.done && !!t.due && t.due <= today;
      case "upcoming":
        return !t.done && !!t.due && t.due > today;
      case "someday":
        return !t.done && !t.due;
      case "done":
        return t.done;
      default:
        return true;
    }
  });
  return list.sort(sortTasks);
}

export function isOverdue(t: Task): boolean {
  return !t.done && !!t.due && daysUntil(t.due) < 0;
}

/** Tag → count across every collection. */
export function tagCounts(d: AppData): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  const add = (tags: string[]) => tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  (["inbox", "ideas", "research", "projects", "tasks", "journal"] as CollectionKey[]).forEach((k) =>
    Object.values(d[k]).forEach((e) => add(e.tags)),
  );
  return [...counts.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export function allTags(d: AppData): string[] {
  return tagCounts(d).map((t) => t.tag);
}

/** Display info for any record, used by search, recents and pickers. */
export function describe(d: AppData, collection: CollectionKey, id: ID): { title: string; route: string; meta: string } | null {
  switch (collection) {
    case "inbox": {
      const i = d.inbox[id];
      return i ? { title: i.text.split("\n")[0] || "Untitled", route: "/inbox", meta: "Inbox" } : null;
    }
    case "ideas": {
      const i = d.ideas[id];
      return i ? { title: i.title || "Untitled idea", route: `/ideas/${id}`, meta: "Idea" } : null;
    }
    case "research": {
      const r = d.research[id];
      return r ? { title: r.title || r.url || "Untitled", route: `/research/${id}`, meta: cap(r.kind) } : null;
    }
    case "projects": {
      const p = d.projects[id];
      return p ? { title: p.name || "Untitled project", route: `/projects/${id}`, meta: "Project" } : null;
    }
    case "tasks": {
      const t = d.tasks[id];
      return t ? { title: t.title || "Untitled task", route: `/tasks?open=${id}`, meta: "Task" } : null;
    }
    case "journal": {
      const j = d.journal[id];
      return j
        ? { title: `Journal — ${formatDay(id, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`, route: `/journal/${id}`, meta: excerpt(j.body, 60) }
        : null;
    }
  }
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
