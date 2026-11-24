// All writes go through these functions. Components never call setState directly.
// Deletes clean up references so relations never point at missing records.
import type {
  ActivityEntry,
  AppData,
  CollectionKey,
  EntityMap,
  ID,
  Idea,
  InboxItem,
  JournalEntry,
  Project,
  ResearchItem,
  Task,
} from "./types";
import { getState, setState } from "./store";
import { newIdea, newInboxItem, newJournal, newProject, newResearch, newTask } from "./factories";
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
    return { ...s, ideas: dropFromMap(s.ideas, id), research, tasks, recent: dropRecent(s, "ideas", id) };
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
  setState((s) => ({ ...s, research: dropFromMap(s.research, id), recent: dropRecent(s, "research", id) }));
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

export function toggleChecklist(projectId: ID, key: string, label: string) {
  const p = getState().projects[projectId];
  if (!p) return;
  const done = !p.checklist[key];
  patchEntity("projects", projectId, { checklist: { ...p.checklist, [key]: done } });
  if (done) logActivity(projectId, `Checked: ${label}`);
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
    return { ...s, projects: dropFromMap(s.projects, id), ideas, research, tasks, recent: dropRecent(s, "projects", id) };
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
