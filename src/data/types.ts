// Core data model for Workbench.
// Every entity lives in one collection of AppData, keyed by id.
// Relations are stored as ids on ONE side only (see docs/ARCHITECTURE.md);
// reverse lookups are derived at read time.

export type ID = string;
/** ISO timestamp, e.g. 2026-11-22T10:15:00.000Z */
export type Timestamp = string;
/** Calendar day, YYYY-MM-DD (local time). */
export type DateKey = string;

export interface BaseEntity {
  id: ID;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  tags: string[];
}

export interface LinkRef {
  id: ID;
  label: string;
  url: string;
}

// ---------- Inbox ----------
export type InboxKind = "thought" | "idea" | "task" | "link" | "reminder" | "research";

export interface InboxItem extends BaseEntity {
  text: string;
  kind: InboxKind;
  url: string;
}

// ---------- Ideas ----------
export type IdeaStatus =
  | "raw"
  | "exploring"
  | "researching"
  | "validated"
  | "in_progress"
  | "on_hold"
  | "completed"
  | "rejected";

export type ScoreKey =
  | "problemClarity"
  | "actionIntent"
  | "competitiveGap"
  | "buildFeasibility"
  | "differentiation"
  | "monetisationFit"
  | "maintenanceBurden";

export type Decision = "build" | "research" | "reject" | null;

export type SearchIntent = "action" | "info" | "mixed" | "";

export interface QueryRow {
  id: ID;
  query: string;
  intent: SearchIntent;
  volume: string;
  difficulty: string;
  notes: string;
}

export interface CompetitorRow {
  id: ID;
  name: string;
  url: string;
  strengths: string;
  weaknesses: string;
}

export type WorksheetKey =
  | "audience"
  | "problem"
  | "serpFeatures"
  | "proposedImprovement"
  | "inputs"
  | "output"
  | "privacy"
  | "complexity"
  | "maintenanceRisks"
  | "monetisation"
  | "evidence"
  | "rejectReasons";

export interface Idea extends BaseEntity {
  title: string;
  summary: string;
  body: string;
  status: IdeaStatus;
  category: string;
  opportunity: string;
  scores: Record<ScoreKey, number | null>;
  gate: { task: boolean; audience: boolean; reason: boolean };
  worksheet: Record<WorksheetKey, string>;
  queries: QueryRow[];
  competitors: CompetitorRow[];
  decision: Decision;
  projectId: ID | null;
  links: LinkRef[];
}

// ---------- Research / Library ----------
export type ResearchKind = "note" | "research" | "resource" | "competitor" | "snippet";

export interface ResearchItem extends BaseEntity {
  title: string;
  kind: ResearchKind;
  url: string;
  sourceName: string;
  publishedAt: DateKey | "";
  body: string;
  takeaways: string;
  observations: string;
  ideaIds: ID[];
  projectIds: ID[];
  /** "chapterSlug#sectionSlug" when created from the handbook. */
  handbookRef: string;
  pinned: boolean;
}

// ---------- Projects ----------
export type ProjectStatus = "planning" | "building" | "launched" | "paused" | "archived";
export type Portfolio = "grow" | "maintain" | "experiment" | "retire" | null;

export type OpsKey =
  | "repository"
  | "hosting"
  | "framework"
  | "nodeVersion"
  | "buildCommand"
  | "outputDir"
  | "deployMethod"
  | "dnsProvider"
  | "registrar"
  | "analytics"
  | "searchConsole"
  | "sitemapUrl"
  | "thirdPartyApis"
  | "privacySetup"
  | "knownLimitations"
  | "lastTested";

export interface ActivityEntry {
  id: ID;
  at: Timestamp;
  text: string;
  /** "auto" entries are written by the app (status changes, etc.). */
  source: "auto" | "manual";
}

/** Named colour from the shared palette (see meta.ts COLORS). "" = default. */
export type ColorKey = "" | "blue" | "orange" | "aqua" | "yellow" | "magenta" | "green" | "violet" | "red";

export interface Project extends BaseEntity {
  name: string;
  description: string;
  /** lucide icon name from PROJECT_ICONS, "" = no icon (nothing is shown). */
  icon: string;
  color: ColorKey;
  status: ProjectStatus;
  portfolio: Portfolio;
  domain: string;
  renewalDate: DateKey | "";
  nextReview: DateKey | "";
  notes: string;
  ops: Record<OpsKey, string>;
  links: LinkRef[];
  activity: ActivityEntry[];
}

// ---------- Tasks ----------
export type Priority = "high" | "medium" | "low";

export interface Subtask {
  id: ID;
  text: string;
  done: boolean;
}

export interface Task extends BaseEntity {
  title: string;
  notes: string;
  subtasks: Subtask[];
  due: DateKey | "";
  priority: Priority;
  done: boolean;
  doneAt: Timestamp | "";
  projectId: ID | null;
  ideaId: ID | null;
}

// ---------- Journal ----------
export interface JournalEntry {
  /** The date is the id: one entry per day. */
  id: DateKey;
  body: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  tags: string[];
}

// ---------- Checklists ----------
export interface ChecklistItem {
  id: ID;
  text: string;
  done: boolean;
  /** Optional group heading, e.g. "A. Product and user value". */
  section: string;
}

export interface Checklist extends BaseEntity {
  title: string;
  /** null = global checklist (not tied to a project). */
  projectId: ID | null;
  /** Template it was created from ("" = blank). Built-in ids start with "builtin:". */
  templateId: string;
  items: ChecklistItem[];
}

// ---------- Templates (user-made; built-ins live in data/templates.ts) ----------
export type TemplateKind = "checklist" | "research" | "journal";

export interface Template extends BaseEntity {
  kind: TemplateKind;
  title: string;
  description: string;
  /** Markdown body for research / journal templates. */
  body: string;
  /** Items for checklist templates. */
  items: { text: string; section: string }[];
}

// ---------- Inspiration boards ----------
export type PinKind = "image" | "video" | "link" | "note" | "color" | "code";

export interface Board extends BaseEntity {
  title: string;
  description: string;
  /** null = global board. */
  projectId: ID | null;
}

export interface Pin extends BaseEntity {
  boardId: ID;
  kind: PinKind;
  /** image / video / link URL. */
  url: string;
  /** note text, code, or a hex colour for "color" pins. */
  text: string;
  caption: string;
}

// ---------- Universe (manual connections between records) ----------
export type NodeCollection = "ideas" | "research" | "projects" | "boards";

export interface NodeRef {
  collection: NodeCollection;
  id: ID;
}

export interface Connection extends BaseEntity {
  from: NodeRef;
  to: NodeRef;
  label: string;
  color: ColorKey;
}

export interface TagMeta {
  color: ColorKey;
  /** Hidden tags are kept on records but not listed in the sidebar. */
  hidden: boolean;
}

// ---------- App ----------
export type CollectionKey =
  | "inbox"
  | "ideas"
  | "research"
  | "projects"
  | "tasks"
  | "journal"
  | "checklists"
  | "templates"
  | "boards"
  | "pins"
  | "connections";

export interface EntityMap {
  inbox: InboxItem;
  ideas: Idea;
  research: ResearchItem;
  projects: Project;
  tasks: Task;
  journal: JournalEntry;
  checklists: Checklist;
  templates: Template;
  boards: Board;
  pins: Pin;
  connections: Connection;
}

export interface RecentRef {
  collection: CollectionKey;
  id: ID;
  at: Timestamp;
}

export interface AppData {
  version: number;
  inbox: Record<ID, InboxItem>;
  ideas: Record<ID, Idea>;
  research: Record<ID, ResearchItem>;
  projects: Record<ID, Project>;
  tasks: Record<ID, Task>;
  journal: Record<DateKey, JournalEntry>;
  checklists: Record<ID, Checklist>;
  templates: Record<ID, Template>;
  boards: Record<ID, Board>;
  pins: Record<ID, Pin>;
  connections: Record<ID, Connection>;
  tagMeta: Record<string, TagMeta>;
  /** Saved dot positions in the Universe view, keyed "collection:id". */
  universe: Record<string, { x: number; y: number }>;
  recent: RecentRef[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";
