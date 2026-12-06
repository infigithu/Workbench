import type { DateKey } from "../data/types";

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function nowIso(): string {
  return new Date().toISOString();
}

/** Local calendar date as YYYY-MM-DD. */
export function toDateKey(d: Date = new Date()): DateKey {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayKey(): DateKey {
  return toDateKey(new Date());
}

export function parseDateKey(key: DateKey): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(key: DateKey, days: number): DateKey {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function isValidDateKey(key: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(parseDateKey(key).getTime());
}

/** Days from today to the given date (negative = past). */
export function daysUntil(key: DateKey): number {
  const ms = parseDateKey(key).getTime() - parseDateKey(todayKey()).getTime();
  return Math.round(ms / 86_400_000);
}

export function formatDay(key: DateKey, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }): string {
  if (!key) return "";
  return parseDateKey(key).toLocaleDateString(undefined, opts);
}

export function formatLongDate(d: Date = new Date()): string {
  return d.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

/** Human description of a due date relative to today. */
export function relativeDay(key: DateKey): string {
  if (!key) return "";
  const n = daysUntil(key);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  if (n < 0) return `${-n} days overdue`;
  if (n < 7) return parseDateKey(key).toLocaleDateString(undefined, { weekday: "long" });
  return formatDay(key);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[—–]/g, "-")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function isUrl(text: string): boolean {
  return /^https?:\/\/\S+$/i.test(text.trim());
}

/** Returns a safe external href, or "" for non-http(s) values (blocks javascript: URLs). */
export function safeHref(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
}

export function normaliseTag(tag: string): string {
  return tag.trim().replace(/^#/, "").toLowerCase().replace(/\s+/g, "-");
}

export function uniq<T>(arr: T[]): T[] {
  return Array.from(new Set(arr));
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Pictures added in the editor are stored inline as data URLs; keep that noise out of previews and search. */
export function stripEmbeddedImages(md: string): string {
  return md.replace(/!\[([^\]]*)\]\(data:[^)]*\)/g, (_m, alt: string) => (alt ? `${alt} ` : " "));
}

/** First non-empty line of markdown, stripped of markup, truncated. */
export function excerpt(md: string, max = 140): string {
  const text = stripEmbeddedImages(md)
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~|\[\]()-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? text.slice(0, max - 1).trimEnd() + "…" : text;
}

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(" ");
}
