// Labels and option lists shared by the UI. Keep wording here, not in components.
import type {
  ColorKey,
  CollectionKey,
  IdeaStatus,
  PinKind,
  InboxKind,
  OpsKey,
  Portfolio,
  Priority,
  ProjectStatus,
  ResearchKind,
  ScoreKey,
  WorksheetKey,
} from "./types";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

export const IDEA_STATUSES: { value: IdeaStatus; label: string; tone: Tone }[] = [
  { value: "raw", label: "Raw idea", tone: "neutral" },
  { value: "exploring", label: "Exploring", tone: "accent" },
  { value: "researching", label: "Researching", tone: "accent" },
  { value: "validated", label: "Validated", tone: "success" },
  { value: "in_progress", label: "In progress", tone: "accent" },
  { value: "on_hold", label: "On hold", tone: "warning" },
  { value: "completed", label: "Completed", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
];

/** Statuses that count as "archived" for the Ideas views. */
export const ARCHIVED_IDEA_STATUSES: IdeaStatus[] = ["completed", "rejected", "on_hold"];

export const IDEA_CATEGORIES = ["Micro-tool", "Software", "Startup", "Content", "Experiment", "Personal"];

/** The seven factors from Handbook Module 1.7. */
export const SCORE_FACTORS: { key: ScoreKey; label: string; low: string; high: string }[] = [
  { key: "problemClarity", label: "Problem clarity", low: "Vague need", high: "Clear, recurring task" },
  { key: "actionIntent", label: "Action intent", low: "Mostly passive reading", high: "Visitor wants an immediate result" },
  { key: "competitiveGap", label: "Competitive gap", low: "Strong existing solutions", high: "Clear, meaningful weakness" },
  { key: "buildFeasibility", label: "Build feasibility", low: "Complex or costly", high: "Small, testable implementation" },
  { key: "differentiation", label: "Differentiation", low: "No credible improvement", high: "Specific user benefit" },
  { key: "monetisationFit", label: "Monetisation fit", low: "Little commercial relevance", high: "Plausible audience or revenue path" },
  { key: "maintenanceBurden", label: "Maintenance burden", low: "High ongoing complexity", high: "Stable, manageable requirements" },
];

/** Research worksheet fields from Handbook Module 1.8 (queries/competitors have their own tables). */
export const WORKSHEET_FIELDS: { key: WorksheetKey; label: string; hint: string }[] = [
  { key: "audience", label: "Target audience", hint: "Who experiences the problem?" },
  { key: "problem", label: "Problem being solved", hint: "What are they trying to do, and what is slow, confusing or missing?" },
  { key: "serpFeatures", label: "Current SERP features", hint: "AI Overviews, snippets, widgets, videos, People Also Ask…" },
  { key: "proposedImprovement", label: "Proposed improvement", hint: "The specific weakness you can genuinely fix." },
  { key: "inputs", label: "Required inputs", hint: "What does the user enter or upload?" },
  { key: "output", label: "Expected output", hint: "What result do they get?" },
  { key: "privacy", label: "Privacy or security concerns", hint: "Does any data leave the browser?" },
  { key: "complexity", label: "Technical complexity", hint: "What is hard to build?" },
  { key: "maintenanceRisks", label: "Maintenance risks", hint: "What could break or need updates?" },
  { key: "monetisation", label: "Possible monetisation", hint: "Ads, affiliate, paid features, API…" },
  { key: "evidence", label: "Evidence supporting demand", hint: "Autocomplete, forums, keyword data, your own need…" },
  { key: "rejectReasons", label: "Reasons to reject the idea", hint: "Be honest. What would make this a bad bet?" },
];

export const RESEARCH_KINDS: { value: ResearchKind; label: string }[] = [
  { value: "research", label: "Research" },
  { value: "note", label: "Note" },
  { value: "resource", label: "Resource" },
  { value: "competitor", label: "Competitor" },
  { value: "snippet", label: "Snippet" },
];

export const INBOX_KINDS: { value: InboxKind; label: string }[] = [
  { value: "thought", label: "Thought" },
  { value: "idea", label: "Idea" },
  { value: "task", label: "Task" },
  { value: "link", label: "Link" },
  { value: "research", label: "Research" },
  { value: "reminder", label: "Reminder" },
];

export const PROJECT_STATUSES: { value: ProjectStatus; label: string; tone: Tone }[] = [
  { value: "planning", label: "Planning", tone: "neutral" },
  { value: "building", label: "Building", tone: "accent" },
  { value: "launched", label: "Launched", tone: "success" },
  { value: "paused", label: "Paused", tone: "warning" },
  { value: "archived", label: "Archived", tone: "neutral" },
];

export const PORTFOLIO_OPTIONS: { value: Exclude<Portfolio, null>; label: string; hint: string }[] = [
  { value: "grow", label: "Grow", hint: "Evidence suggests meaningful demand and room to improve." },
  { value: "maintain", label: "Maintain", hint: "Works and has value, needs limited changes." },
  { value: "experiment", label: "Experiment", hint: "A specific improvement or channel is worth testing." },
  { value: "retire", label: "Retire", hint: "Costs or risks outweigh the value." },
];

export const PRIORITIES: { value: Priority; label: string; tone: Tone }[] = [
  { value: "high", label: "High", tone: "danger" },
  { value: "medium", label: "Medium", tone: "warning" },
  { value: "low", label: "Low", tone: "neutral" },
];

/** Operations record from Handbook Module 10.4 (domain, renewal, next review live on the project itself). */
export const OPS_FIELDS: { key: OpsKey; label: string }[] = [
  { key: "repository", label: "Repository" },
  { key: "hosting", label: "Hosting project" },
  { key: "framework", label: "Framework and version" },
  { key: "nodeVersion", label: "Node version" },
  { key: "buildCommand", label: "Build command" },
  { key: "outputDir", label: "Output directory" },
  { key: "deployMethod", label: "Deployment method" },
  { key: "dnsProvider", label: "DNS provider" },
  { key: "registrar", label: "Registrar" },
  { key: "analytics", label: "Analytics" },
  { key: "searchConsole", label: "Search Console property" },
  { key: "sitemapUrl", label: "Sitemap URL" },
  { key: "thirdPartyApis", label: "Third-party APIs" },
  { key: "privacySetup", label: "Privacy and consent setup" },
  { key: "knownLimitations", label: "Known limitations" },
  { key: "lastTested", label: "Last tested" },
];

export function labelOf<T extends string | null>(list: { value: T; label: string }[], value: T): string {
  return list.find((o) => o.value === value)?.label ?? "";
}

export function toneOf<T extends string>(list: { value: T; tone: Tone }[], value: T): Tone {
  return list.find((o) => o.value === value)?.tone ?? "neutral";
}

/** Shared colour palette (CSS vars --c-<key>). Order matters: it is the chart/categorical order. */
export const COLORS: { value: Exclude<ColorKey, "">; label: string }[] = [
  { value: "blue", label: "Blue" },
  { value: "orange", label: "Orange" },
  { value: "aqua", label: "Aqua" },
  { value: "yellow", label: "Yellow" },
  { value: "magenta", label: "Magenta" },
  { value: "green", label: "Green" },
  { value: "violet", label: "Violet" },
  { value: "red", label: "Red" },
];

/** CSS colour expression for a palette key ("" falls back to the given default). */
export function colorVar(key: ColorKey | undefined, fallback = "var(--text-3)"): string {
  return key ? `var(--c-${key})` : fallback;
}

/** Identity colour of each kind of record. Used by the dashboard, universe and sidebar. */
export const ENTITY_COLOR: Partial<Record<CollectionKey, Exclude<ColorKey, "">>> = {
  projects: "blue",
  ideas: "orange",
  research: "aqua",
  inbox: "yellow",
  journal: "magenta",
  tasks: "green",
  boards: "violet",
  checklists: "red",
};

export const PIN_KINDS: { value: PinKind; label: string }[] = [
  { value: "image", label: "Image" },
  { value: "video", label: "Video" },
  { value: "link", label: "Link" },
  { value: "note", label: "Note" },
  { value: "color", label: "Colour" },
  { value: "code", label: "Code" },
];
