// The "/" command menu: what each entry is, how it is found, and what it does.
import type { Editor, Range } from "@tiptap/core";
import {
  AlertTriangle,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Info,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Quote,
  Table,
  Type,
  Video,
  type LucideIcon,
} from "lucide-react";

export interface SlashContext {
  editor: Editor;
  range: Range;
  /** Opens the file picker for an image. */
  pickImage: () => void;
  /** Opens the link prompt to embed a video or image URL. */
  askEmbed: () => void;
}

export interface SlashItem {
  id: string;
  title: string;
  hint: string;
  icon: LucideIcon;
  group: "Basic" | "Lists" | "Blocks" | "Media";
  keywords: string[];
  run: (ctx: SlashContext) => void;
}

const chain = (c: SlashContext) => c.editor.chain().focus().deleteRange(c.range);

export const SLASH_ITEMS: SlashItem[] = [
  { id: "text", title: "Text", hint: "Plain paragraph", icon: Type, group: "Basic", keywords: ["paragraph", "plain", "p"], run: (c) => chain(c).setParagraph().run() },
  { id: "h1", title: "Heading 1", hint: "Big section title", icon: Heading1, group: "Basic", keywords: ["h1", "title", "heading"], run: (c) => chain(c).setNode("heading", { level: 1 }).run() },
  { id: "h2", title: "Heading 2", hint: "Medium section title", icon: Heading2, group: "Basic", keywords: ["h2", "subtitle", "heading"], run: (c) => chain(c).setNode("heading", { level: 2 }).run() },
  { id: "h3", title: "Heading 3", hint: "Small section title", icon: Heading3, group: "Basic", keywords: ["h3", "heading"], run: (c) => chain(c).setNode("heading", { level: 3 }).run() },
  { id: "bullet", title: "Bulleted list", hint: "A simple list", icon: List, group: "Lists", keywords: ["ul", "unordered", "bullets", "list"], run: (c) => chain(c).toggleBulletList().run() },
  { id: "numbered", title: "Numbered list", hint: "A list with order", icon: ListOrdered, group: "Lists", keywords: ["ol", "ordered", "numbers", "list"], run: (c) => chain(c).toggleOrderedList().run() },
  { id: "todo", title: "To-do list", hint: "Track tasks with checkboxes", icon: ListChecks, group: "Lists", keywords: ["todo", "task", "checkbox", "checklist"], run: (c) => chain(c).toggleTaskList().run() },
  { id: "quote", title: "Quote", hint: "Capture a quote", icon: Quote, group: "Blocks", keywords: ["blockquote", "cite"], run: (c) => chain(c).setBlockquote().run() },
  { id: "callout", title: "Callout", hint: "Make a tip stand out", icon: Info, group: "Blocks", keywords: ["tip", "note", "info", "highlight box"], run: (c) => chain(c).wrapIn("callout", { kind: "tip" }).run() },
  { id: "warning", title: "Warning callout", hint: "Flag a risk or caveat", icon: AlertTriangle, group: "Blocks", keywords: ["caution", "alert", "danger", "callout"], run: (c) => chain(c).wrapIn("callout", { kind: "warning" }).run() },
  { id: "code", title: "Code block", hint: "Code with a language", icon: Code2, group: "Blocks", keywords: ["snippet", "pre", "```", "programming"], run: (c) => chain(c).setCodeBlock().run() },
  { id: "table", title: "Table", hint: "Rows and columns", icon: Table, group: "Blocks", keywords: ["grid", "rows", "columns", "spreadsheet"], run: (c) => chain(c).insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { id: "divider", title: "Divider", hint: "Visually separate sections", icon: Minus, group: "Blocks", keywords: ["hr", "line", "rule", "separator", "---"], run: (c) => chain(c).setHorizontalRule().run() },
  {
    id: "image",
    title: "Image",
    hint: "Upload from your device",
    icon: ImageIcon,
    group: "Media",
    keywords: ["picture", "photo", "upload", "img"],
    run: (c) => {
      c.editor.chain().focus().deleteRange(c.range).run();
      c.pickImage();
    },
  },
  {
    id: "embed",
    title: "Video or image link",
    hint: "YouTube, Vimeo, .mp4 or an image URL",
    icon: Video,
    group: "Media",
    keywords: ["youtube", "vimeo", "video", "embed", "url", "link"],
    run: (c) => {
      c.editor.chain().focus().deleteRange(c.range).run();
      c.askEmbed();
    },
  },
];

/** Items matching what was typed after "/": title prefix first, then keyword prefix, then substring. */
export function filterSlashItems(query: string, items: SlashItem[] = SLASH_ITEMS): SlashItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  const scored: { item: SlashItem; score: number }[] = [];
  for (const item of items) {
    const title = item.title.toLowerCase();
    let score = -1;
    if (title.startsWith(q)) score = 0;
    else if (title.split(" ").some((w) => w.startsWith(q))) score = 1;
    else if (item.keywords.some((k) => k.startsWith(q))) score = 2;
    else if (title.includes(q) || item.keywords.some((k) => k.includes(q))) score = 3;
    if (score >= 0) scored.push({ item, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((s) => s.item);
}
