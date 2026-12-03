// Read-only helpers that derive values from AppData. Pure functions, easy to test.
import type { AppData, Board, Checklist, CollectionKey, ColorKey, ID, Idea, NodeCollection, NodeRef, Pin, ResearchItem, Task } from "./types";
import { ENTITY_COLOR, SCORE_FACTORS } from "./meta";
import { daysUntil, excerpt, formatDay, toDateKey, todayKey } from "../lib/utils";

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

export function checklistStats(c: Checklist): { done: number; total: number } {
  return { done: c.items.filter((i) => i.done).length, total: c.items.length };
}

export function checklistsFor(d: AppData, projectId: ID | null): Checklist[] {
  return Object.values(d.checklists)
    .filter((c) => c.projectId === projectId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Progress of a project = all items across its checklists plus its tasks. */
export function projectProgress(d: AppData, projectId: ID): { done: number; total: number } {
  let done = 0;
  let total = 0;
  for (const c of checklistsFor(d, projectId)) {
    const s = checklistStats(c);
    done += s.done;
    total += s.total;
  }
  for (const t of Object.values(d.tasks)) {
    if (t.projectId !== projectId) continue;
    total += 1;
    if (t.done) done += 1;
  }
  return { done, total };
}

export interface Milestone {
  id: string;
  label: string;
  done: number;
  total: number;
  /** Where clicking the milestone should go, e.g. a checklist anchor. */
  checklistId?: ID;
}

/**
 * Milestones for the progress timeline: one per checklist section (or per checklist
 * when it has no sections), in checklist order, then a final "Tasks" milestone.
 */
export function projectMilestones(d: AppData, projectId: ID): Milestone[] {
  const out: Milestone[] = [];
  for (const c of checklistsFor(d, projectId)) {
    const sections = new Map<string, { done: number; total: number }>();
    for (const i of c.items) {
      const s = sections.get(i.section) ?? { done: 0, total: 0 };
      s.total += 1;
      if (i.done) s.done += 1;
      sections.set(i.section, s);
    }
    if (sections.size <= 1) {
      out.push({ id: c.id, label: c.title || "Checklist", ...checklistStats(c), checklistId: c.id });
    } else {
      for (const [name, s] of sections) out.push({ id: `${c.id}:${name}`, label: name || c.title, ...s, checklistId: c.id });
    }
  }
  const tasks = Object.values(d.tasks).filter((t) => t.projectId === projectId);
  if (tasks.length) out.push({ id: "tasks", label: "Tasks", done: tasks.filter((t) => t.done).length, total: tasks.length });
  return out;
}

export function boardsFor(d: AppData, projectId: ID | null): Board[] {
  return Object.values(d.boards)
    .filter((b) => b.projectId === projectId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function pinsFor(d: AppData, boardId: ID): Pin[] {
  return Object.values(d.pins)
    .filter((p) => p.boardId === boardId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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

const TAGGED: CollectionKey[] = ["inbox", "ideas", "research", "projects", "tasks", "journal", "checklists", "boards", "pins"];

/** Tag → count across every collection. */
export function tagCounts(d: AppData): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  const add = (tags: string[]) => tags.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  TAGGED.forEach((k) => Object.values(d[k] as Record<string, { tags: string[] }>).forEach((e) => add(e.tags)));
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
    case "checklists": {
      const c = d.checklists[id];
      return c ? { title: c.title || "Checklist", route: c.projectId ? `/projects/${c.projectId}?tab=checklists` : `/checklists#${id}`, meta: "Checklist" } : null;
    }
    case "boards": {
      const b = d.boards[id];
      return b ? { title: b.title || "Board", route: `/inspiration/${id}`, meta: "Board" } : null;
    }
    case "templates":
      return d.templates[id] ? { title: d.templates[id].title || "Template", route: "/templates", meta: "Template" } : null;
    default:
      return null;
  }
}

// ---------- universe graph ----------
export interface GraphNode {
  key: string;
  ref: NodeRef;
  label: string;
  color: ColorKey;
  /** Number of edges; drives the dot size. */
  degree: number;
  route: string;
}

export interface GraphEdge {
  key: string;
  from: string;
  to: string;
  /** "manual" edges are Connections the user drew; the rest come from relations. */
  kind: "manual" | "relation";
  label: string;
  color: ColorKey;
  connectionId?: ID;
}

export const nodeKey = (r: NodeRef) => `${r.collection}:${r.id}`;

/** Builds the Universe graph from records, their relations and manual connections. */
export function buildGraph(d: AppData, include: NodeCollection[] = ["projects", "ideas", "research", "boards"]): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes = new Map<string, GraphNode>();
  const add = (collection: NodeCollection, id: ID, label: string, route: string, color: ColorKey) => {
    if (!include.includes(collection)) return;
    const ref = { collection, id };
    nodes.set(nodeKey(ref), { key: nodeKey(ref), ref, label, color, degree: 0, route });
  };
  for (const p of Object.values(d.projects)) add("projects", p.id, p.name || "Untitled project", `/projects/${p.id}`, p.color || ENTITY_COLOR.projects!);
  for (const i of Object.values(d.ideas)) add("ideas", i.id, i.title || "Untitled idea", `/ideas/${i.id}`, ENTITY_COLOR.ideas!);
  for (const r of Object.values(d.research)) add("research", r.id, r.title || r.url || "Untitled", `/research/${r.id}`, ENTITY_COLOR.research!);
  for (const b of Object.values(d.boards)) add("boards", b.id, b.title || "Board", `/inspiration/${b.id}`, ENTITY_COLOR.boards!);

  const edges: GraphEdge[] = [];
  const seen = new Set<string>();
  const link = (a: string, b: string, e: Omit<GraphEdge, "key" | "from" | "to">) => {
    if (!nodes.has(a) || !nodes.has(b) || a === b) return;
    const k = a < b ? `${a}|${b}` : `${b}|${a}`;
    if (seen.has(k + e.kind)) return;
    seen.add(k + e.kind);
    edges.push({ key: k + e.kind, from: a, to: b, ...e });
    nodes.get(a)!.degree += 1;
    nodes.get(b)!.degree += 1;
  };
  for (const i of Object.values(d.ideas)) if (i.projectId) link(`ideas:${i.id}`, `projects:${i.projectId}`, { kind: "relation", label: "", color: "" });
  for (const r of Object.values(d.research)) {
    r.ideaIds.forEach((x) => link(`research:${r.id}`, `ideas:${x}`, { kind: "relation", label: "", color: "" }));
    r.projectIds.forEach((x) => link(`research:${r.id}`, `projects:${x}`, { kind: "relation", label: "", color: "" }));
  }
  for (const b of Object.values(d.boards)) if (b.projectId) link(`boards:${b.id}`, `projects:${b.projectId}`, { kind: "relation", label: "", color: "" });
  for (const c of Object.values(d.connections))
    link(nodeKey(c.from), nodeKey(c.to), { kind: "manual", label: c.label, color: c.color, connectionId: c.id });

  return { nodes: [...nodes.values()], edges };
}

// ---------- dashboard ----------
/** Count of items per value of a field, in the order of `options`. */
export function countBy<T, V extends string>(items: T[], get: (t: T) => V, options: { value: V; label: string }[]): { value: V; label: string; count: number }[] {
  return options.map((o) => ({ ...o, count: items.filter((i) => get(i) === o.value).length }));
}

/** Tasks completed per day for the last `days` days (oldest first). */
export function completedPerDay(d: AppData, days = 14): { day: string; count: number }[] {
  const today = todayKey();
  const out: { day: string; count: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    out.push({ day: key, count: 0 });
  }
  const index = new Map(out.map((o, i) => [o.day, i]));
  for (const t of Object.values(d.tasks)) {
    if (!t.done || !t.doneAt) continue;
    const dt = new Date(t.doneAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const i = index.get(key);
    if (i !== undefined && key <= today) out[i].count += 1;
  }
  return out;
}

const CREATED_IN: CollectionKey[] = ["inbox", "ideas", "research", "projects", "tasks", "checklists", "pins"];

/**
 * Per day for the last `days` days (oldest first): records created across the workspace and
 * tasks completed. Drives the dashboard activity chart.
 */
export function activityPerDay(d: AppData, days = 14): { day: string; created: number; completed: number }[] {
  const out = completedPerDay(d, days).map((c) => ({ day: c.day, created: 0, completed: c.count }));
  const index = new Map(out.map((o, i) => [o.day, i]));
  for (const k of CREATED_IN) {
    for (const e of Object.values(d[k] as Record<string, { createdAt?: string }>)) {
      if (!e.createdAt) continue;
      const dt = new Date(e.createdAt);
      if (Number.isNaN(dt.getTime())) continue;
      const i = index.get(toDateKey(dt));
      if (i !== undefined) out[i].created += 1;
    }
  }
  return out;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
