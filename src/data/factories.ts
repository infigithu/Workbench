// Default values for every entity, plus normalisation used when loading/importing data.
// Normalisers make old or partial records safe: missing fields get defaults.
import type {
  AppData,
  Board,
  Checklist,
  ChecklistItem,
  Connection,
  Idea,
  InboxItem,
  JournalEntry,
  OpsKey,
  Project,
  ResearchItem,
  ScoreKey,
  Pin,
  Task,
  Template,
  WorksheetKey,
} from "./types";
import { COLORS, OPS_FIELDS, SCORE_FACTORS, WORKSHEET_FIELDS } from "./meta";
import { CHECKLIST } from "../content/handbook";
import { HANDBOOK_TEMPLATE_ID, handbookSectionLabel } from "./templates";
import { nowIso, uid } from "../lib/utils";

/**
 * v1: original model.
 * v2: checklists, templates, boards, pins, connections, tagMeta, universe;
 *     project.icon/color; task.subtasks. project.checklist (handbook keys) migrates
 *     to a Checklist record created from the handbook template.
 */
export const SCHEMA_VERSION = 2;

export function emptyData(): AppData {
  return {
    version: SCHEMA_VERSION,
    inbox: {},
    ideas: {},
    research: {},
    projects: {},
    tasks: {},
    journal: {},
    checklists: {},
    templates: {},
    boards: {},
    pins: {},
    connections: {},
    tagMeta: {},
    universe: {},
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
    icon: "",
    color: "",
    status: "planning",
    portfolio: null,
    domain: "",
    renewalDate: "",
    nextReview: "",
    notes: "",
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
    subtasks: [],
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

export function newChecklistItem(p: Partial<ChecklistItem> = {}): ChecklistItem {
  return { id: uid(), text: "", done: false, section: "", ...p };
}

export function newChecklist(p: Partial<Checklist> = {}): Checklist {
  return { ...base(), title: "", projectId: null, templateId: "", items: [], ...p };
}

export function newTemplate(p: Partial<Template> = {}): Template {
  return { ...base(), kind: "checklist", title: "", description: "", body: "", items: [], ...p };
}

export function newBoard(p: Partial<Board> = {}): Board {
  return { ...base(), title: "", description: "", projectId: null, ...p };
}

export function newPin(p: Partial<Pin> = {}): Pin {
  return { ...base(), boardId: "", kind: "note", url: "", text: "", caption: "", ...p };
}

export function newConnection(p: Partial<Connection> = {}): Connection {
  return { ...base(), from: { collection: "projects", id: "" }, to: { collection: "projects", id: "" }, label: "", color: "", ...p };
}

/** Converts the v1 handbook checklist map ({"A-1": true}) into a Checklist record. */
export function checklistFromHandbookMap(projectId: string, map: Record<string, boolean>): Checklist {
  const items = CHECKLIST.flatMap((s) =>
    s.items.map((i) => newChecklistItem({ text: i.label, section: handbookSectionLabel(s.letter, s.title), done: !!map[i.key] })),
  );
  return newChecklist({ title: "Launch checklist", projectId, templateId: HANDBOOK_TEMPLATE_ID, items });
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
  const known = ["inbox", "ideas", "research", "projects", "tasks", "journal", "checklists", "boards"];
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
  const validColor = (c: unknown) => (COLORS.some((x) => x.value === c) ? (c as Project["color"]) : "");
  data.projects = normaliseMap(raw.projects, (p) => {
    const { checklist: _legacy, ...rest } = p as Partial<Project> & { checklist?: unknown };
    return newProject({ ...rest, color: validColor(rest.color), icon: typeof rest.icon === "string" ? rest.icon : "", ops: { ...emptyOps(), ...(rest.ops ?? {}) } });
  });
  data.tasks = normaliseMap(raw.tasks, (p) => newTask({ ...p, subtasks: Array.isArray(p.subtasks) ? p.subtasks.filter((x) => isObj(x)).map((x) => ({ id: x.id || uid(), text: String(x.text ?? ""), done: !!x.done })) : [] }));
  data.journal = normaliseMap(raw.journal, (p) => ({ ...newJournal(p.id ?? ""), ...p }) as JournalEntry);
  data.checklists = normaliseMap(raw.checklists, (p) =>
    newChecklist({ ...p, items: Array.isArray(p.items) ? p.items.filter((x) => isObj(x)).map((x) => newChecklistItem(x)) : [] }),
  );
  data.templates = normaliseMap(raw.templates, (p) =>
    newTemplate({ ...p, items: Array.isArray(p.items) ? p.items.filter((x) => isObj(x)).map((x) => ({ text: String(x.text ?? ""), section: String(x.section ?? "") })) : [] }),
  );
  data.boards = normaliseMap(raw.boards, newBoard);
  data.pins = normaliseMap(raw.pins, newPin);
  data.connections = normaliseMap(raw.connections, (p) => newConnection({ ...p, color: validColor(p.color) }));
  data.connections = Object.fromEntries(Object.entries(data.connections).filter(([, c]) => isObj(c.from) && isObj(c.to) && c.from.id && c.to.id));
  data.tagMeta = isObj(raw.tagMeta)
    ? Object.fromEntries(
        Object.entries(raw.tagMeta)
          .filter(([, v]) => isObj(v))
          .map(([k, v]) => [k, { color: validColor((v as AnyRecord).color), hidden: !!(v as AnyRecord).hidden }]),
      )
    : {};
  data.universe = isObj(raw.universe)
    ? Object.fromEntries(
        Object.entries(raw.universe).filter(([, v]) => isObj(v) && Number.isFinite((v as AnyRecord).x) && Number.isFinite((v as AnyRecord).y)),
      ) as AppData["universe"]
    : {};

  // v1 → v2: the handbook checklist map on each project becomes a Checklist record.
  if (isObj(raw.projects)) {
    for (const [key, value] of Object.entries(raw.projects)) {
      if (!isObj(value) || !isObj(value.checklist)) continue;
      const id = (value.id as string) || key;
      const map = value.checklist as Record<string, boolean>;
      const alreadyMigrated = Object.values(data.checklists).some((c) => c.projectId === id && c.templateId === HANDBOOK_TEMPLATE_ID);
      if (!alreadyMigrated && Object.values(map).some(Boolean)) {
        const c = checklistFromHandbookMap(id, map);
        data.checklists[c.id] = c;
      }
    }
  }
  data.recent = Array.isArray(raw.recent)
    ? (raw.recent as AppData["recent"]).filter((r) => isObj(r) && r.collection && r.id)
    : [];
  return data;
}
