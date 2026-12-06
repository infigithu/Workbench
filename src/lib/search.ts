// Global search over every collection plus the handbook.
// Simple, fast and dependency-free: token match with field weights.
// Query syntax: words (all must match), #tag (must have tag), type:idea|research|project|task|journal|inbox|handbook
import type { AppData } from "../data/types";
import { HANDBOOK } from "../content/handbook";
import { excerpt, formatDay, stripEmbeddedImages } from "./utils";

export type ResultType = "idea" | "research" | "project" | "task" | "journal" | "inbox" | "checklist" | "board" | "handbook";

export interface SearchResult {
  type: ResultType;
  id: string;
  title: string;
  snippet: string;
  route: string;
  score: number;
  updatedAt: string;
  tags: string[];
}

export interface ParsedQuery {
  terms: string[];
  tags: string[];
  types: ResultType[];
}

const TYPE_ALIASES: Record<string, ResultType> = {
  idea: "idea",
  ideas: "idea",
  research: "research",
  note: "research",
  notes: "research",
  resource: "research",
  project: "project",
  projects: "project",
  task: "task",
  tasks: "task",
  journal: "journal",
  inbox: "inbox",
  checklist: "checklist",
  checklists: "checklist",
  board: "board",
  boards: "board",
  inspiration: "board",
  pin: "board",
  handbook: "handbook",
  kb: "handbook",
  knowledge: "handbook",
};

export function parseQuery(q: string): ParsedQuery {
  const terms: string[] = [];
  const tags: string[] = [];
  const types: ResultType[] = [];
  for (const raw of q.trim().toLowerCase().split(/\s+/).filter(Boolean)) {
    if (raw.startsWith("#") && raw.length > 1) tags.push(raw.slice(1));
    else if (raw.startsWith("type:") && TYPE_ALIASES[raw.slice(5)]) types.push(TYPE_ALIASES[raw.slice(5)]);
    else terms.push(raw);
  }
  return { terms, tags, types };
}

interface Doc {
  type: ResultType;
  id: string;
  title: string;
  body: string;
  route: string;
  updatedAt: string;
  tags: string[];
}

function docs(d: AppData): Doc[] {
  const out: Doc[] = [];
  for (const i of Object.values(d.ideas))
    out.push({
      type: "idea",
      id: i.id,
      title: i.title || "Untitled idea",
      body: [i.summary, i.opportunity, i.body, ...Object.values(i.worksheet), ...i.queries.map((q) => `${q.query} ${q.notes}`), ...i.competitors.map((c) => `${c.name} ${c.url} ${c.strengths} ${c.weaknesses}`)].join(" "),
      route: `/ideas/${i.id}`,
      updatedAt: i.updatedAt,
      tags: i.tags,
    });
  for (const r of Object.values(d.research))
    out.push({
      type: "research",
      id: r.id,
      title: r.title || r.url || "Untitled",
      body: [r.url, r.sourceName, r.body, r.takeaways, r.observations, r.kind].join(" "),
      route: `/research/${r.id}`,
      updatedAt: r.updatedAt,
      tags: r.tags,
    });
  for (const p of Object.values(d.projects))
    out.push({
      type: "project",
      id: p.id,
      title: p.name || "Untitled project",
      body: [p.description, p.domain, p.notes, ...Object.values(p.ops), ...p.links.map((l) => `${l.label} ${l.url}`)].join(" "),
      route: `/projects/${p.id}`,
      updatedAt: p.updatedAt,
      tags: p.tags,
    });
  for (const t of Object.values(d.tasks))
    out.push({ type: "task", id: t.id, title: t.title || "Untitled task", body: t.notes, route: `/tasks?open=${t.id}`, updatedAt: t.updatedAt, tags: t.tags });
  for (const j of Object.values(d.journal))
    out.push({
      type: "journal",
      id: j.id,
      title: `Journal — ${formatDay(j.id, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`,
      body: j.body,
      route: `/journal/${j.id}`,
      updatedAt: j.updatedAt,
      tags: j.tags,
    });
  for (const i of Object.values(d.inbox))
    out.push({ type: "inbox", id: i.id, title: i.text.split("\n")[0] || "Untitled", body: i.text, route: "/inbox", updatedAt: i.updatedAt, tags: i.tags });
  for (const c of Object.values(d.checklists))
    out.push({
      type: "checklist",
      id: c.id,
      title: c.title || "Checklist",
      body: c.items.map((i) => `${i.section} ${i.text}`).join(" "),
      route: c.projectId ? `/projects/${c.projectId}?tab=checklists` : `/checklists#${c.id}`,
      updatedAt: c.updatedAt,
      tags: c.tags,
    });
  for (const b of Object.values(d.boards)) {
    const pins = Object.values(d.pins).filter((p) => p.boardId === b.id);
    out.push({
      type: "board",
      id: b.id,
      title: b.title || "Board",
      body: [b.description, ...pins.map((p) => `${p.caption} ${p.text} ${p.url}`)].join(" "),
      route: `/inspiration/${b.id}`,
      updatedAt: b.updatedAt,
      tags: uniqTags([...b.tags, ...pins.flatMap((p) => p.tags)]),
    });
  }
  for (const c of HANDBOOK)
    for (const s of c.sections)
      out.push({
        type: "handbook",
        id: `${c.slug}#${s.id}`,
        title: s.heading ? `${s.heading}` : c.title,
        body: `${c.title} ${s.text}`,
        route: `/knowledge/${c.slug}${s.heading ? `#${s.id}` : ""}`,
        updatedAt: "",
        tags: [],
      });
  return out.map((doc) => ({ ...doc, body: stripEmbeddedImages(doc.body) }));
}

const uniqTags = (t: string[]) => Array.from(new Set(t));

function snippetFor(body: string, terms: string[]): string {
  const plain = excerpt(body, 100000);
  if (!terms.length) return plain.slice(0, 140);
  const lower = plain.toLowerCase();
  const at = lower.indexOf(terms[0]);
  if (at < 0) return plain.slice(0, 140);
  const start = Math.max(0, at - 50);
  return (start > 0 ? "…" : "") + plain.slice(start, start + 160).trim() + (start + 160 < plain.length ? "…" : "");
}

export function search(d: AppData, q: string, limit = 50): SearchResult[] {
  const pq = parseQuery(q);
  if (!pq.terms.length && !pq.tags.length && !pq.types.length) return [];
  const results: SearchResult[] = [];
  for (const doc of docs(d)) {
    if (pq.types.length && !pq.types.includes(doc.type)) continue;
    if (pq.tags.length && !pq.tags.every((t) => doc.tags.includes(t))) continue;
    const title = doc.title.toLowerCase();
    const body = doc.body.toLowerCase();
    let score = 0;
    let ok = true;
    for (const term of pq.terms) {
      const inTitle = title.includes(term);
      const inBody = body.includes(term) || doc.tags.some((t) => t.includes(term));
      if (!inTitle && !inBody) {
        ok = false;
        break;
      }
      score += (inTitle ? 5 : 0) + (inBody ? 1 : 0) + (title.startsWith(term) ? 2 : 0);
    }
    if (!ok) continue;
    if (doc.type !== "handbook") score += 0.5; // your own data first on ties
    results.push({
      type: doc.type,
      id: doc.id,
      title: doc.title,
      snippet: snippetFor(doc.body, pq.terms),
      route: doc.route,
      score,
      updatedAt: doc.updatedAt,
      tags: doc.tags,
    });
  }
  return results.sort((a, b) => b.score - a.score || b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit);
}

export const RESULT_LABEL: Record<ResultType, string> = {
  idea: "Idea",
  research: "Research",
  project: "Project",
  task: "Task",
  journal: "Journal",
  inbox: "Inbox",
  checklist: "Checklist",
  board: "Inspiration",
  handbook: "Knowledge",
};
