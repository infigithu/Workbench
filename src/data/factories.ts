// Default values for every entity, plus normalisation used when loading/importing data.
// Normalisers make old or partial records safe: missing fields get defaults.
import type {
  AppData,
  Idea,
  InboxItem,
  JournalEntry,
  OpsKey,
  Project,
  ResearchItem,
  ScoreKey,
  Task,
  WorksheetKey,
} from "./types";
import { OPS_FIELDS, SCORE_FACTORS, WORKSHEET_FIELDS } from "./meta";
import { nowIso, uid } from "../lib/utils";

export const SCHEMA_VERSION = 1;

export function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    inbox: {},
    ideas: {},
    research: {},
    projects: {},
    tasks: {},
    journal: {},
    recent: [],
  };
}

function base() {
  const t = nowIso();
  return { id: uid(), createdAt: t, updatedAt: t, tags: [] as string[] };
}

const emptyScores = () =>
  Object.fromEntries(SCORE_FACTORS.map((f) => [f.key, null])) as Record<ScoreKey, number | null>;
const emptyWorksheet = () =>
  Object.fromEntries(WORKSHEET_FIELDS.map((f) => [f.key, ""])) as Record<WorksheetKey, string>;
const emptyOps = () => Object.fromEntries(OPS_FIELDS.map((f) => [f.key, ""])) as Record<OpsKey, string>;

export function newInboxItem(p: Partial<InboxItem> = {}): InboxItem {
  return { ...base(), text: "", kind: "thought", url: "", ...p };
}

export function newIdea(p: Partial<Idea> = {}): Idea {
  return {
    ...base(),
    title: "",
    summary: "",
    body: "",
    status: "raw",
    category: "",
    opportunity: "",
    scores: emptyScores(),
    gate: { task: false, audience: false, reason: false },
    worksheet: emptyWorksheet(),
    queries: [],
    competitors: [],
    decision: null,
    projectId: null,
    links: [],
    ...p,
  };
}

export function newResearch(p: Partial<ResearchItem> = {}): ResearchItem {
  return {
    ...base(),
    title: "",
    kind: "research",
    url: "",
    sourceName: "",
    publishedAt: "",
    body: "",
    takeaways: "",
    observations: "",
    ideaIds: [],
    projectIds: [],
    handbookRef: "",
    pinned: false,
    ...p,
  };
}

export function newProject(p: Partial<Project> = {}): Project {
  const b = base();
  return {
    ...b,
    name: "",
    description: "",
    status: "planning",
    portfolio: null,
    domain: "",
    renewalDate: "",
    nextReview: "",
    notes: "",
    checklist: {},
    ops: emptyOps(),
    links: [],
    activity: [{ id: uid(), at: b.createdAt, text: "Project created", source: "auto" }],
    ...p,
  };
}

export function newTask(p: Partial<Task> = {}): Task {
  return {
    ...base(),
    title: "",
    notes: "",
    due: "",
    priority: "medium",
    done: false,
    doneAt: "",
    projectId: null,
    ideaId: null,
    ...p,
  };
}

export function newJournal(date: string, body = ""): JournalEntry {
  const t = nowIso();
  return { id: date, body, createdAt: t, updatedAt: t, tags: [] };
}

// ---------- normalisation (load / import) ----------

type AnyRecord = Record<string, unknown>;

function isObj(v: unknown): v is AnyRecord {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function normaliseMap<T extends { id: string }>(raw: unknown, make: (p: Partial<T>) => T): Record<string, T> {
  const out: Record<string, T> = {};
  if (!isObj(raw)) return out;
  for (const [key, value] of Object.entries(raw)) {
    if (!isObj(value)) continue;
    const item = make({ ...(value as Partial<T>), id: (value.id as string) || key });
    out[item.id] = item;
  }
  return out;
}

/**
 * Accepts anything (parsed JSON) and returns valid AppData.
 * Throws if the value clearly isn't Workbench data.
 */
export function normaliseData(raw: unknown): AppData {
  if (!isObj(raw)) throw new Error("Not a Workbench data file.");
  const known = ["inbox", "ideas", "research", "projects", "tasks", "journal"];
  if (!known.some((k) => k in raw)) throw new Error("No Workbench collections found in this file.");

  const data = emptyData();
  data.inbox = normaliseMap(raw.inbox, newInboxItem);
  data.ideas = normaliseMap(raw.ideas, (p) =>
    newIdea({
      ...p,
      scores: { ...emptyScores(), ...(p.scores ?? {}) },
      worksheet: { ...emptyWorksheet(), ...(p.worksheet ?? {}) },
      gate: { task: false, audience: false, reason: false, ...(p.gate ?? {}) },
    }),
  );
  data.research = normaliseMap(raw.research, newResearch);
  data.projects = normaliseMap(raw.projects, (p) => newProject({ ...p, ops: { ...emptyOps(), ...(p.ops ?? {}) } }));
  data.tasks = normaliseMap(raw.tasks, newTask);
  data.journal = normaliseMap(raw.journal, (p) => ({ ...newJournal(p.id ?? ""), ...p }) as JournalEntry);
  data.recent = Array.isArray(raw.recent)
    ? (raw.recent as AppData["recent"]).filter((r) => isObj(r) && r.collection && r.id)
    : [];
  return data;
}
