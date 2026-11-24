// Parses the bundled handbook (Pandoc-flavoured Markdown) into chapters and sections
// that the Knowledge page can navigate, search and act on.
// The source file is kept verbatim in handbook.md; we only normalise syntax so
// it renders (Pandoc tables -> GFM tables, "---" -> em dash). Content is not summarised.
import raw from "./handbook.md?raw";
import { slugify } from "../lib/utils";

export interface HandbookSection {
  /** Unique within the chapter. "intro" for text before the first ## heading. */
  id: string;
  heading: string;
  markdown: string;
  /** Plain text for search. */
  text: string;
}

export interface HandbookChapter {
  slug: string;
  title: string;
  /** e.g. "Opportunity discovery and idea validation" */
  shortTitle: string;
  module: number | null;
  sections: HandbookSection[];
}

export interface ChecklistSection {
  letter: string;
  title: string;
  /** Chapter slug that explains this section. */
  chapter: string;
  items: { key: string; label: string }[];
}

const FENCE = /^\s*```/;

/** Splits lines into fenced-code and normal segments so transforms skip code. */
function mapOutsideCode(lines: string[], fn: (chunk: string[]) => string[]): string[] {
  const out: string[] = [];
  let buf: string[] = [];
  let inCode = false;
  for (const line of lines) {
    if (FENCE.test(line)) {
      if (!inCode) {
        out.push(...fn(buf));
        buf = [];
      }
      out.push(line);
      inCode = !inCode;
      continue;
    }
    if (inCode) out.push(line);
    else buf.push(line);
  }
  out.push(...(inCode ? buf : fn(buf)));
  return out;
}

const DASH_GROUPS = /^\s*-{3,}(\s+-{3,})+\s*$/;
const FULL_DASH = /^\s*-{20,}\s*$/;

function columnRanges(dashLine: string): [number, number][] {
  const ranges: [number, number][] = [];
  const re = /-+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(dashLine))) ranges.push([m.index, m.index + m[0].length]);
  return ranges;
}

function cellsFor(line: string, ranges: [number, number][]): string[] {
  return ranges.map(([start], i) => {
    const end = i + 1 < ranges.length ? ranges[i + 1][0] : line.length;
    return line.slice(start, end).trim();
  });
}

const esc = (s: string) => s.replace(/\|/g, "\\|");

/** Converts Pandoc simple and multiline tables to GFM pipe tables. */
export function convertPandocTables(lines: string[]): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    // Multiline table: full dash line, header, dash groups, rows separated by blanks, full dash line.
    if (FULL_DASH.test(line) && i + 2 < lines.length && DASH_GROUPS.test(lines[i + 2])) {
      const ranges = columnRanges(lines[i + 2]);
      const header = cellsFor(lines[i + 1], ranges);
      const rows: string[][] = [];
      let j = i + 3;
      let current: string[][] = [];
      const flush = () => {
        if (!current.length) return;
        rows.push(ranges.map((_, c) => current.map((r) => r[c]).filter(Boolean).join(" ")));
        current = [];
      };
      while (j < lines.length && !FULL_DASH.test(lines[j])) {
        if (lines[j].trim() === "") flush();
        else current.push(cellsFor(lines[j], ranges));
        j++;
      }
      flush();
      out.push(`| ${header.map(esc).join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`);
      rows.forEach((r) => out.push(`| ${r.map(esc).join(" | ")} |`));
      i = j + 1;
      continue;
    }
    // Simple table: header, dash groups, one row per line, ends at blank line.
    if (i + 1 < lines.length && line.trim() && DASH_GROUPS.test(lines[i + 1]) && !FULL_DASH.test(line)) {
      const ranges = columnRanges(lines[i + 1]);
      // Right-aligned headers may start before the dash group; slice from previous column end instead.
      const header = cellsFor(line, ranges);
      out.push(`| ${header.map(esc).join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`);
      let j = i + 2;
      while (j < lines.length && lines[j].trim() !== "") {
        out.push(`| ${cellsFor(lines[j], ranges).map(esc).join(" | ")} |`);
        j++;
      }
      i = j;
      continue;
    }
    out.push(line);
    i++;
  }
  return out;
}

function normaliseProse(lines: string[]): string[] {
  return lines.map((l) => {
    if (/^-{20,}\s*$/.test(l)) return "---";
    // GFM table delimiter rows must keep their hyphens.
    if (/^\|(\s*---\s*\|)+\s*$/.test(l)) return l;
    return l
      .replace(/ --- /g, " — ")
      .replace(/(\S)---(\S)/g, "$1—$2")
      .replace(/(\d)--(\d)/g, "$1–$2")
      .replace(/ -- /g, " – ");
  });
}

function toPlain(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*/g, " "))
    .replace(/[|#>*_`\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitSections(body: string[]): HandbookSection[] {
  const sections: HandbookSection[] = [];
  let heading = "";
  let buf: string[] = [];
  let inCode = false;
  const used = new Set<string>();
  const push = () => {
    const markdown = buf.join("\n").trim();
    if (!markdown && !heading) return;
    let id = heading ? slugify(heading) || "section" : "intro";
    while (used.has(id)) id += "-x";
    used.add(id);
    sections.push({ id, heading, markdown, text: toPlain(`${heading} ${markdown}`) });
  };
  for (const line of body) {
    if (FENCE.test(line)) inCode = !inCode;
    if (!inCode && /^## /.test(line)) {
      push();
      heading = line.replace(/^## /, "").trim();
      buf = [];
    } else {
      buf.push(line);
    }
  }
  push();
  return sections;
}

export function parseHandbook(source: string): HandbookChapter[] {
  let lines = source.replace(/\r\n/g, "\n").split("\n");
  lines = mapOutsideCode(lines, (chunk) => normaliseProse(convertPandocTables(chunk)));

  const chapters: { title: string; body: string[] }[] = [];
  let inCode = false;
  for (const line of lines) {
    if (FENCE.test(line)) inCode = !inCode;
    if (!inCode && /^# /.test(line)) {
      chapters.push({ title: line.replace(/^# /, "").trim(), body: [] });
    } else if (chapters.length) {
      chapters[chapters.length - 1].body.push(line);
    }
  }

  return chapters.map((c, index) => {
    const moduleMatch = c.title.match(/^Module (\d+)\s*[—-]+\s*(.*)$/);
    const module = moduleMatch ? Number(moduleMatch[1]) : null;
    const isIntro = index === 0;
    const title = isIntro ? "Introduction" : c.title;
    const shortTitle = moduleMatch ? moduleMatch[2] : title;
    const slug = module ? `module-${module}` : slugify(title);
    // Trailing horizontal rules separate chapters in the source; drop them.
    while (c.body.length && ["---", ""].includes(c.body[c.body.length - 1].trim())) c.body.pop();
    return { slug, title, shortTitle, module, sections: splitSections(c.body) };
  });
}

const CHAPTER_FOR_LETTER: Record<string, string> = {
  A: "module-1",
  B: "module-2",
  C: "module-3",
  D: "module-4",
  E: "module-5",
  F: "module-6",
  G: "module-7",
  H: "module-8",
  I: "module-9",
  J: "module-10",
};

export function parseChecklist(chapters: HandbookChapter[]): ChecklistSection[] {
  const chapter = chapters.find((c) => /checklist/i.test(c.title));
  if (!chapter) return [];
  return chapter.sections
    .filter((s) => /^[A-Z]\. /.test(s.heading))
    .map((s) => {
      const letter = s.heading[0];
      // Join wrapped continuation lines onto their list item.
      const items: string[] = [];
      for (const line of s.markdown.split("\n")) {
        const m = line.match(/^-\s+\[ \]\s+(.*)$/);
        if (m) items.push(m[1].trim());
        else if (line.trim() && items.length && /^\s+/.test(line)) items[items.length - 1] += " " + line.trim();
      }
      return {
        letter,
        title: s.heading.slice(3).trim(),
        chapter: CHAPTER_FOR_LETTER[letter] ?? "",
        items: items.map((label, i) => ({ key: `${letter}-${i + 1}`, label: label.replace(/`/g, "") })),
      };
    });
}

export const HANDBOOK: HandbookChapter[] = parseHandbook(raw);
export const CHECKLIST: ChecklistSection[] = parseChecklist(HANDBOOK);

export function getChapter(slug: string): HandbookChapter | undefined {
  return HANDBOOK.find((c) => c.slug === slug);
}

/** ref format: "chapterSlug#sectionId" */
export function resolveRef(ref: string): { chapter: HandbookChapter; section?: HandbookSection } | null {
  const [slug, sectionId] = ref.split("#");
  const chapter = getChapter(slug);
  if (!chapter) return null;
  return { chapter, section: chapter.sections.find((s) => s.id === sectionId) };
}
