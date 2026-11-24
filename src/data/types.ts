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

export interface Project extends BaseEntity {
  name: string;
  description: string;
  status: ProjectStatus;
  portfolio: Portfolio;
  domain: string;
  renewalDate: DateKey | "";
  nextReview: DateKey | "";
  notes: string;
  /** Keys come from the handbook master checklist, e.g. "A-3". */
  checklist: Record<string, boolean>;
  ops: Record<OpsKey, string>;
  links: LinkRef[];
  activity: ActivityEntry[];
}

// ---------- Tasks ----------
export type Priority = "high" | "medium" | "low";

export interface Task extends BaseEntity {
  title: string;
  notes: string;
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

// ---------- App ----------
export type CollectionKey = "inbox" | "ideas" | "research" | "projects" | "tasks" | "journal";

export interface EntityMap {
  inbox: InboxItem;
  ideas: Idea;
  research: ResearchItem;
  projects: Project;
  tasks: Task;
  journal: JournalEntry;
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
  recent: RecentRef[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";
