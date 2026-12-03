// All writes go through these functions. Components never call setState directly.
// Deletes clean up references so relations never point at missing records.
import type {
  ActivityEntry,
  AppData,
  Board,
  Checklist,
  ChecklistItem,
  CollectionKey,
  ColorKey,
  Connection,
  EntityMap,
  ID,
  Idea,
  InboxItem,
  JournalEntry,
  NodeRef,
  Pin,
  Project,
  ResearchItem,
  Task,
  TagMeta,
  Template,
} from "./types";
import { getState, setState } from "./store";
import {
  newBoard,
  newChecklist,
  newChecklistItem,
  newConnection,
  newIdea,
  newInboxItem,
  newJournal,
  newPin,
  newProject,
  newResearch,
  newTask,
  newTemplate,
} from "./factories";
import { findTemplate } from "./templates";
import { IDEA_STATUSES, PROJECT_STATUSES, labelOf } from "./meta";
import { isUrl, normaliseTag, nowIso, uid, uniq } from "../lib/utils";

const MAX_RECENT = 20;

function put<K extends CollectionKey>(s: AppData, key: K, item: EntityMap[K]): AppData {
  return { ...s, [key]: { ...(s[key] as Record<string, EntityMap[K]>), [item.id]: item } };
}

function patchEntity<K extends CollectionKey>(key: K, id: ID, patch: Partial<EntityMap[K]>) {
  setState((s) => {
    const current = (s[key] as Record<string, EntityMap[K]>)[id];
    if (!current) return s;
    const next = { ...current, ...patch, updatedAt: nowIso() } as EntityMap[K];
    if ("tags" in patch && patch.tags) next.tags = uniq((patch.tags as string[]).map(normaliseTag).filter(Boolean));
    return put(s, key, next);
  });
}

function dropFromMap<T>(map: Record<string, T>, id: ID): Record<string, T> {
  const { [id]: _removed, ...rest } = map;
  return rest;
}

function dropRecent(s: AppData, collection: CollectionKey, id: ID): AppData["recent"] {
  return s.recent.filter((r) => !(r.collection === collection && r.id === id));
}

/** Removes Universe connections and the saved dot position for a deleted record. */
function dropNode(s: AppData, collection: NodeRef["collection"], id: ID): Pick<AppData, "connections" | "universe"> {
  const hit = (r: NodeRef) => r.collection === collection && r.id === id;
  const connections = Object.fromEntries(Object.entries(s.connections).filter(([, c]) => !hit(c.from) && !hit(c.to)));
  const { [`${collection}:${id}`]: _pos, ...universe } = s.universe;
  return { connections, universe };
}

// ---------- recent ----------
export function touchRecent(collection: CollectionKey, id: ID) {
  setState((s) => {
    if (s.recent[0]?.collection === collection && s.recent[0]?.id === id) return s;
    const recent = [{ collection, id, at: nowIso() }, ...dropRecent(s, collection, id)].slice(0, MAX_RECENT);
    return { ...s, recent };
  });
}

// ---------- inbox ----------
export function captureInbox(text: string, kind: InboxItem["kind"] = "thought", tags: string[] = []): InboxItem {
  const trimmed = text.trim();
  const url = isUrl(trimmed) ? trimmed : (trimmed.match(/https?:\/\/\S+/)?.[0] ?? "");
  const item = newInboxItem({
    text: trimmed,
    kind: kind === "thought" && url && url === trimmed ? "link" : kind,
    url,
    tags: uniq(tags.map(normaliseTag).filter(Boolean)),
  });
  setState((s) => put(s, "inbox", item));
  return item;
}

export const updateInbox = (id: ID, patch: Partial<InboxItem>) => patchEntity("inbox", id, patch);

export function deleteInbox(id: ID) {
  setState((s) => ({ ...s, inbox: dropFromMap(s.inbox, id) }));
}

export function restoreInbox(item: InboxItem) {
  setState((s) => put(s, "inbox", item));
}

export type TriageTarget = "idea" | "research" | "note" | "task";

/** Turns an inbox item into a real record and removes it from the inbox. Returns the route to open. */
export function triageInbox(id: ID, target: TriageTarget): string | null {
  const item = getState().inbox[id];
  if (!item) return null;
  const firstLine = item.text.split("\n")[0].slice(0, 120);
  const rest = item.text.includes("\n") ? item.text.slice(item.text.indexOf("\n") + 1).trim() : "";
  let route = "";
  setState((s) => {
    let next = { ...s, inbox: dropFromMap(s.inbox, id) };
    if (target === "idea") {
      const idea = newIdea({ title: firstLine, summary: rest, tags: item.tags });
      next = put(next, "ideas", idea);
      route = `/ideas/${idea.id}`;
    } else if (target === "task") {
      const task = newTask({ title: firstLine, notes: rest, tags: item.tags });
      next = put(next, "tasks", task);
      route = `/tasks`;
    } else {
      const r = newResearch({
        title: item.url && firstLine === item.url ? item.url : firstLine,
        kind: target === "note" ? "note" : item.kind === "link" ? "resource" : "research",
        url: item.url,
        body: rest,
        tags: item.tags,
      });
      next = put(next, "research", r);
      route = `/research/${r.id}`;
    }
    return next;
  });
  return route;
}

// ---------- ideas ----------
export function createIdea(p: Partial<Idea> = {}): Idea {
  const idea = newIdea(p);
  setState((s) => put(s, "ideas", idea));
  return idea;
}

export const updateIdea = (id: ID, patch: Partial<Idea>) => patchEntity("ideas", id, patch);

export function deleteIdea(id: ID) {
  setState((s) => {
    const research = Object.fromEntries(
      Object.entries(s.research).map(([k, r]) =>
        r.ideaIds.includes(id) ? [k, { ...r, ideaIds: r.ideaIds.filter((x) => x !== id) }] : [k, r],
      ),
    );
    const tasks = Object.fromEntries(
      Object.entries(s.tasks).map(([k, t]) => (t.ideaId === id ? [k, { ...t, ideaId: null }] : [k, t])),
    );
    return { ...s, ideas: dropFromMap(s.ideas, id), research, tasks, recent: dropRecent(s, "ideas", id), ...dropNode(s, "ideas", id) };
  });
}

/** Creates a project from an idea, links them and logs it. */
export function promoteIdeaToProject(ideaId: ID): Project | null {
  const idea = getState().ideas[ideaId];
  if (!idea) return null;
  if (idea.projectId && getState().projects[idea.projectId]) return getState().projects[idea.projectId];
  const project = newProject({
    name: idea.title || "Untitled project",
    description: idea.opportunity || idea.summary,
    tags: idea.tags,
    status: "planning",
  });
  project.activity = [
    { id: uid(), at: project.createdAt, text: `Created from idea "${idea.title || "Untitled"}"`, source: "auto" },
  ];
  setState((s) => {
    let next = put(s, "projects", project);
    next = put(next, "ideas", { ...idea, projectId: project.id, decision: "build", status: "in_progress", updatedAt: nowIso() });
    // Research linked to the idea becomes linked to the project too.
    const research = Object.fromEntries(
      Object.entries(next.research).map(([k, r]) =>
        r.ideaIds.includes(ideaId) && !r.projectIds.includes(project.id)
          ? [k, { ...r, projectIds: [...r.projectIds, project.id] }]
          : [k, r],
      ),
    );
    return { ...next, research };
  });
  return project;
}

export function setIdeaStatus(id: ID, status: Idea["status"]) {
  const idea = getState().ideas[id];
  if (!idea || idea.status === status) return;
  updateIdea(id, { status });
  if (idea.projectId) logActivity(idea.projectId, `Idea "${idea.title}" moved to ${labelOf(IDEA_STATUSES, status)}`);
}

// ---------- research ----------
export function createResearch(p: Partial<ResearchItem> = {}): ResearchItem {
  const r = newResearch(p);
  setState((s) => put(s, "research", r));
  if (r.projectIds.length) r.projectIds.forEach((pid) => logActivity(pid, `Added ${r.kind}: ${r.title || "Untitled"}`));
  return r;
}

export const updateResearch = (id: ID, patch: Partial<ResearchItem>) => patchEntity("research", id, patch);

export function deleteResearch(id: ID) {
  setState((s) => ({ ...s, research: dropFromMap(s.research, id), recent: dropRecent(s, "research", id), ...dropNode(s, "research", id) }));
}

export function linkResearch(researchId: ID, target: { ideaId?: ID; projectId?: ID }, linked: boolean) {
  const r = getState().research[researchId];
  if (!r) return;
  const toggle = (list: ID[], v?: ID) => (!v ? list : linked ? uniq([...list, v]) : list.filter((x) => x !== v));
  updateResearch(researchId, { ideaIds: toggle(r.ideaIds, target.ideaId), projectIds: toggle(r.projectIds, target.projectId) });
  if (linked && target.projectId) logActivity(target.projectId, `Linked ${r.kind}: ${r.title || "Untitled"}`);
}

// ---------- projects ----------
export function createProject(p: Partial<Project> = {}): Project {
  const project = newProject(p);
  setState((s) => put(s, "projects", project));
  return project;
}

export function updateProject(id: ID, patch: Partial<Project>) {
  const before = getState().projects[id];
  patchEntity("projects", id, patch);
  if (before && patch.status && patch.status !== before.status) {
    logActivity(id, `Status changed to ${labelOf(PROJECT_STATUSES, patch.status)}`);
  }
}

export function logActivity(projectId: ID, text: string, source: ActivityEntry["source"] = "auto") {
  setState((s) => {
    const p = s.projects[projectId];
    if (!p) return s;
    const entry: ActivityEntry = { id: uid(), at: nowIso(), text, source };
    return put(s, "projects", { ...p, activity: [entry, ...p.activity].slice(0, 200), updatedAt: entry.at });
  });
}

export function deleteProject(id: ID) {
  setState((s) => {
    const ideas = Object.fromEntries(
      Object.entries(s.ideas).map(([k, i]) => (i.projectId === id ? [k, { ...i, projectId: null }] : [k, i])),
    );
    const research = Object.fromEntries(
      Object.entries(s.research).map(([k, r]) =>
        r.projectIds.includes(id) ? [k, { ...r, projectIds: r.projectIds.filter((x) => x !== id) }] : [k, r],
      ),
    );
    const tasks = Object.fromEntries(
      Object.entries(s.tasks).map(([k, t]) => (t.projectId === id ? [k, { ...t, projectId: null }] : [k, t])),
    );
    // Project checklists go with the project; its inspiration boards are kept as global boards.
    const checklists = Object.fromEntries(Object.entries(s.checklists).filter(([, c]) => c.projectId !== id));
    const boards = Object.fromEntries(
      Object.entries(s.boards).map(([k, b]) => (b.projectId === id ? [k, { ...b, projectId: null }] : [k, b])),
    );
    return {
      ...s,
      projects: dropFromMap(s.projects, id),
      ideas,
      research,
      tasks,
      checklists,
      boards,
      recent: dropRecent(s, "projects", id),
      ...dropNode(s, "projects", id),
    };
  });
}

// ---------- tasks ----------
export function createTask(p: Partial<Task> = {}): Task {
  const t = newTask(p);
  setState((s) => put(s, "tasks", t));
  if (t.projectId) logActivity(t.projectId, `Task added: ${t.title}`);
  return t;
}

export const updateTask = (id: ID, patch: Partial<Task>) => patchEntity("tasks", id, patch);

export function toggleTask(id: ID) {
  const t = getState().tasks[id];
  if (!t) return;
  const done = !t.done;
  updateTask(id, { done, doneAt: done ? nowIso() : "" });
  if (done && t.projectId) logActivity(t.projectId, `Task done: ${t.title}`);
}

export function deleteTask(id: ID) {
  setState((s) => ({ ...s, tasks: dropFromMap(s.tasks, id) }));
}

export function restoreTask(task: Task) {
  setState((s) => put(s, "tasks", task));
}

// ---------- journal ----------
export function saveJournal(date: string, body: string) {
  setState((s) => {
    const existing = s.journal[date];
    if (!existing && !body.trim()) return s;
    const entry: JournalEntry = existing ? { ...existing, body, updatedAt: nowIso() } : newJournal(date, body);
    return { ...s, journal: { ...s.journal, [date]: entry } };
  });
}

export function deleteJournal(date: string) {
  setState((s) => ({ ...s, journal: dropFromMap(s.journal, date), recent: dropRecent(s, "journal", date) }));
}

// ---------- subtasks ----------
function patchSubtasks(taskId: ID, fn: (list: Task["subtasks"]) => Task["subtasks"]) {
  const t = getState().tasks[taskId];
  if (t) updateTask(taskId, { subtasks: fn(t.subtasks) });
}

export const addSubtask = (taskId: ID, text: string) => patchSubtasks(taskId, (l) => [...l, { id: uid(), text: text.trim(), done: false }]);
export const toggleSubtask = (taskId: ID, id: ID) => patchSubtasks(taskId, (l) => l.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
export const renameSubtask = (taskId: ID, id: ID, text: string) => patchSubtasks(taskId, (l) => l.map((x) => (x.id === id ? { ...x, text } : x)));
export const removeSubtask = (taskId: ID, id: ID) => patchSubtasks(taskId, (l) => l.filter((x) => x.id !== id));

// ---------- checklists ----------
/** Creates a checklist, optionally filled from a built-in or user template. */
export function createChecklist(p: { projectId?: ID | null; templateId?: string; title?: string } = {}): Checklist {
  const tpl = p.templateId ? findTemplate(getState().templates, p.templateId) : undefined;
  const c = newChecklist({
    title: p.title ?? tpl?.title ?? "Checklist",
    projectId: p.projectId ?? null,
    templateId: tpl?.id ?? "",
    items: (tpl?.items ?? []).map((i) => newChecklistItem({ text: i.text, section: i.section })),
  });
  setState((s) => put(s, "checklists", c));
  if (c.projectId) logActivity(c.projectId, `Checklist added: ${c.title}`);
  return c;
}

export const updateChecklist = (id: ID, patch: Partial<Checklist>) => patchEntity("checklists", id, patch);

export function deleteChecklist(id: ID) {
  setState((s) => ({ ...s, checklists: dropFromMap(s.checklists, id) }));
}

export function restoreChecklist(c: Checklist) {
  setState((s) => put(s, "checklists", c));
}

function patchItems(id: ID, fn: (items: ChecklistItem[]) => ChecklistItem[]) {
  const c = getState().checklists[id];
  if (c) updateChecklist(id, { items: fn(c.items) });
}

export function addChecklistItem(id: ID, text: string, section = ""): void {
  if (!text.trim()) return;
  patchItems(id, (items) => [...items, newChecklistItem({ text: text.trim(), section })]);
}

export const updateChecklistItem = (id: ID, itemId: ID, patch: Partial<ChecklistItem>) =>
  patchItems(id, (items) => items.map((i) => (i.id === itemId ? { ...i, ...patch } : i)));

export const removeChecklistItem = (id: ID, itemId: ID) => patchItems(id, (items) => items.filter((i) => i.id !== itemId));

/** Moves an item to a new index (used by drag and drop and Alt+arrow keys). */
export function moveChecklistItem(id: ID, itemId: ID, toIndex: number) {
  patchItems(id, (items) => {
    const from = items.findIndex((i) => i.id === itemId);
    if (from < 0) return items;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    const to = Math.max(0, Math.min(next.length, toIndex));
    // The item joins the section it was dropped into (the item it lands before, or the last one).
    const neighbour = next[to] ?? next[to - 1];
    next.splice(to, 0, neighbour ? { ...moved, section: neighbour.section } : moved);
    return next;
  });
}

export function toggleChecklistItem(id: ID, itemId: ID) {
  const c = getState().checklists[id];
  const item = c?.items.find((i) => i.id === itemId);
  if (!c || !item) return;
  updateChecklistItem(id, itemId, { done: !item.done });
  if (!item.done && c.projectId) logActivity(c.projectId, `Checked: ${item.text}`);
}

export const resetChecklist = (id: ID) => patchItems(id, (items) => items.map((i) => ({ ...i, done: false })));

// ---------- templates ----------
export function createTemplate(p: Partial<Template> = {}): Template {
  const t = newTemplate(p);
  setState((s) => put(s, "templates", t));
  return t;
}

export const updateTemplate = (id: ID, patch: Partial<Template>) => patchEntity("templates", id, patch);

export function deleteTemplate(id: ID) {
  setState((s) => ({ ...s, templates: dropFromMap(s.templates, id) }));
}

/** Saves a checklist's items (unchecked) as a reusable user template. */
export function saveChecklistAsTemplate(checklistId: ID): Template | null {
  const c = getState().checklists[checklistId];
  if (!c) return null;
  return createTemplate({ kind: "checklist", title: c.title, items: c.items.map((i) => ({ text: i.text, section: i.section })) });
}

// ---------- inspiration boards ----------
export function createBoard(p: Partial<Board> = {}): Board {
  const b = newBoard({ title: "Inspiration", ...p });
  setState((s) => put(s, "boards", b));
  if (b.projectId) logActivity(b.projectId, `Board added: ${b.title}`);
  return b;
}

export const updateBoard = (id: ID, patch: Partial<Board>) => patchEntity("boards", id, patch);

/** Deletes a board and its pins. */
export function deleteBoard(id: ID) {
  setState((s) => ({
    ...s,
    boards: dropFromMap(s.boards, id),
    pins: Object.fromEntries(Object.entries(s.pins).filter(([, p]) => p.boardId !== id)),
    recent: dropRecent(s, "boards", id),
    ...dropNode(s, "boards", id),
  }));
}

export function createPin(p: Partial<Pin> & { boardId: ID }): Pin {
  const pin = newPin(p);
  setState((s) => put(s, "pins", pin));
  return pin;
}

export const updatePin = (id: ID, patch: Partial<Pin>) => patchEntity("pins", id, patch);

export function deletePin(id: ID) {
  setState((s) => ({ ...s, pins: dropFromMap(s.pins, id) }));
}

export function restorePin(pin: Pin) {
  setState((s) => put(s, "pins", pin));
}

/** "Swap" a pin to another board (global or another project's). */
export function movePin(id: ID, boardId: ID) {
  if (getState().boards[boardId]) updatePin(id, { boardId });
}

// ---------- universe ----------
const sameRef = (a: NodeRef, b: NodeRef) => a.collection === b.collection && a.id === b.id;

/** Links two records in the Universe. Returns the existing link if they are already connected. */
export function connect(from: NodeRef, to: NodeRef, p: { label?: string; color?: ColorKey } = {}): Connection | null {
  if (sameRef(from, to)) return null;
  const existing = Object.values(getState().connections).find((c) => (sameRef(c.from, from) && sameRef(c.to, to)) || (sameRef(c.from, to) && sameRef(c.to, from)));
  if (existing) return existing;
  const c = newConnection({ from, to, label: p.label ?? "", color: p.color ?? "" });
  setState((s) => put(s, "connections", c));
  return c;
}

export const updateConnection = (id: ID, patch: Partial<Connection>) => patchEntity("connections", id, patch);

export function deleteConnection(id: ID) {
  setState((s) => ({ ...s, connections: dropFromMap(s.connections, id) }));
}

export function setNodePositions(positions: Record<string, { x: number; y: number }>) {
  setState((s) => ({ ...s, universe: { ...s.universe, ...positions } }));
}

export function resetUniverseLayout() {
  setState((s) => ({ ...s, universe: {} }));
}

// ---------- tags ----------
const TAGGED: CollectionKey[] = ["inbox", "ideas", "research", "projects", "tasks", "journal", "checklists", "boards", "pins"];

function mapTags(s: AppData, fn: (tags: string[]) => string[]): AppData {
  const next = { ...s } as AppData;
  for (const key of TAGGED) {
    const map = s[key] as Record<string, { tags: string[] }>;
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [id, e] of Object.entries(map)) {
      const tags = fn(e.tags);
      if (tags !== e.tags) changed = true;
      out[id] = tags === e.tags ? e : { ...e, tags };
    }
    if (changed) (next as unknown as Record<string, unknown>)[key] = out;
  }
  return next;
}

/** Renames a tag everywhere. Renaming onto an existing tag merges them. */
export function renameTag(from: string, to: string) {
  const target = normaliseTag(to);
  if (!target || target === from) return;
  setState((s) => {
    const next = mapTags(s, (tags) => (tags.includes(from) ? uniq(tags.map((t) => (t === from ? target : t))) : tags));
    const { [from]: meta, ...rest } = s.tagMeta;
    return { ...next, tagMeta: meta && !rest[target] ? { ...rest, [target]: meta } : rest };
  });
}

/** Removes a tag from every record. */
export function deleteTag(tag: string) {
  setState((s) => {
    const next = mapTags(s, (tags) => (tags.includes(tag) ? tags.filter((t) => t !== tag) : tags));
    const { [tag]: _m, ...tagMeta } = s.tagMeta;
    return { ...next, tagMeta };
  });
}

export function setTagMeta(tag: string, patch: Partial<TagMeta>) {
  setState((s) => ({ ...s, tagMeta: { ...s.tagMeta, [tag]: { ...{ color: "" as ColorKey, hidden: false }, ...s.tagMeta[tag], ...patch } } }));
}
