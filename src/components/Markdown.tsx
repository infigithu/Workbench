// Markdown editor (write) + renderer (read). Plain-text markdown is the storage format,
// so content stays portable to any future database or Notion.
import { lazy, Suspense, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  Bold,
  Code,
  Eye,
  FileCode,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image,
  Info,
  Italic,
  Link,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  PenLine,
  Quote,
  SquareCode,
  Strikethrough,
  Table,
  type LucideIcon,
} from "lucide-react";
import { renderMarkdown, toggleTaskInMarkdown } from "../lib/markdown";
import { cx } from "../lib/utils";

// The block editor (TipTap) is loaded on demand so pages that only read notes stay light.
const BlockEditor = lazy(() => import("./editor/BlockEditor"));
type Mode = "write" | "markdown" | "read";

export function MarkdownView({ source, onToggleTask, className }: { source: string; onToggleTask?: (next: string) => void; className?: string }) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  return (
    <div
      className={cx("prose", className)}
      onClick={(e) => {
        const el = e.target as HTMLElement;
        if (el instanceof HTMLButtonElement && el.dataset.copy) {
          const code = el.closest(".code-block")?.querySelector("code")?.textContent ?? "";
          navigator.clipboard?.writeText(code).then(
            () => {
              el.textContent = "Copied";
              setTimeout(() => (el.textContent = "Copy"), 1500);
            },
            () => (el.textContent = "Copy failed"),
          );
          return;
        }
        if (el instanceof HTMLInputElement && el.dataset.task !== undefined) {
          if (!onToggleTask) {
            e.preventDefault();
            return;
          }
          onToggleTask(toggleTaskInMarkdown(source, Number(el.dataset.task)));
        }
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

interface EditorProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  minRows?: number;
  /** Start in read mode when there is content. */
  preferRead?: boolean;
  label?: string;
}

const LIST_RE = /^(\s*)([-*+]|\d+\.)(\s+)(\[[ xX]\]\s+)?/;

export function MarkdownEditor({ value, onChange, placeholder = "Write… Markdown works: # heading, - list, - [ ] task, **bold**", minRows = 8, preferRead = false, label = "Content" }: EditorProps) {
  const [mode, setMode] = useState<Mode>(preferRead && value.trim() ? "read" : "write");
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const apply = (next: string, selStart: number, selEnd = selStart) => {
    onChange(next);
    requestAnimationFrame(() => {
      const el = ref.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(selStart, selEnd);
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + 2}px`;
    });
  };

  const wrap = (before: string, after = before, fallback = "text") => {
    const el = ref.current!;
    const { selectionStart: s, selectionEnd: e } = el;
    const selected = value.slice(s, e) || fallback;
    const next = value.slice(0, s) + before + selected + after + value.slice(e);
    apply(next, s + before.length, s + before.length + selected.length);
  };

  /** Adds a prefix to every selected line (or toggles it off when all lines have it). */
  const prefixLines = (prefix: string | ((i: number) => string)) => {
    const el = ref.current!;
    const { selectionStart: s, selectionEnd: e } = el;
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const lineEnd = value.indexOf("\n", e) === -1 ? value.length : value.indexOf("\n", e);
    const lines = value.slice(lineStart, lineEnd).split("\n");
    const pre = (i: number) => (typeof prefix === "string" ? prefix : prefix(i));
    const all = lines.every((l, i) => l.startsWith(pre(i)));
    const changed = lines.map((l, i) => (all ? l.slice(pre(i).length) : pre(i) + l.replace(/^(#{1,6} |> |- \[[ x]\] |- |\d+\. )/, "")));
    const block = changed.join("\n");
    apply(value.slice(0, lineStart) + block + value.slice(lineEnd), lineStart, lineStart + block.length);
  };

  /** Inserts a block on its own lines at the cursor. `select` picks a range inside the block. */
  const insertBlock = (block: string, select?: [number, number]) => {
    const el = ref.current!;
    const { selectionStart: s, selectionEnd: e } = el;
    const before = value.slice(0, s);
    const lead = before && !before.endsWith("\n\n") ? (before.endsWith("\n") ? "\n" : "\n\n") : "";
    const next = before + lead + block + "\n" + value.slice(e);
    const base = s + lead.length;
    apply(next, select ? base + select[0] : base + block.length, select ? base + select[1] : base + block.length);
  };

  const tools: ({ icon: LucideIcon; label: string; run: () => void } | "sep")[] = [
    { icon: Heading1, label: "Heading 1", run: () => prefixLines("# ") },
    { icon: Heading2, label: "Heading 2", run: () => prefixLines("## ") },
    { icon: Heading3, label: "Heading 3", run: () => prefixLines("### ") },
    "sep",
    { icon: Bold, label: "Bold (⌘B)", run: () => wrap("**") },
    { icon: Italic, label: "Italic (⌘I)", run: () => wrap("_") },
    { icon: Strikethrough, label: "Strikethrough", run: () => wrap("~~") },
    { icon: Highlighter, label: "Highlight", run: () => wrap("==") },
    { icon: Code, label: "Inline code (⌘E)", run: () => wrap("`", "`", "code") },
    "sep",
    { icon: List, label: "Bulleted list", run: () => prefixLines("- ") },
    { icon: ListOrdered, label: "Numbered list", run: () => prefixLines((i) => `${i + 1}. `) },
    { icon: ListChecks, label: "Checklist", run: () => prefixLines("- [ ] ") },
    { icon: Quote, label: "Quote", run: () => prefixLines("> ") },
    { icon: Info, label: "Callout", run: () => insertBlock("> [!TIP]\n> Write the callout here", [11, 33]) },
    "sep",
    { icon: SquareCode, label: "Code block", run: () => insertBlock("```js\n\n```", [3, 5]) },
    { icon: Link, label: "Link (⌘⇧K)", run: () => linkAtCursor() },
    { icon: Image, label: "Image or video (paste a URL on its own line)", run: () => insertBlock("https://", [0, 8]) },
    { icon: Table, label: "Table", run: () => insertBlock("| Column | Column |\n| --- | --- |\n|  |  |", [2, 8]) },
    { icon: Minus, label: "Divider", run: () => insertBlock("---") },
  ];

  const linkAtCursor = () => {
    const el = ref.current!;
    const { selectionStart: s, selectionEnd: en } = el;
    const text = value.slice(s, en) || "link";
    const next = value.slice(0, s) + `[${text}](https://)` + value.slice(en);
    const urlStart = s + text.length + 3;
    apply(next, urlStart, urlStart + 8);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && !e.shiftKey && e.key.toLowerCase() === "b") {
      e.preventDefault();
      wrap("**");
    } else if (mod && !e.shiftKey && e.key.toLowerCase() === "i") {
      e.preventDefault();
      wrap("_");
    } else if (mod && !e.shiftKey && e.key.toLowerCase() === "e") {
      e.preventDefault();
      wrap("`");
    } else if (mod && e.shiftKey && e.key.toLowerCase() === "k") {
      e.preventDefault();
      e.stopPropagation();
      linkAtCursor();
    } else if (mod && e.key === "Enter") {
      e.preventDefault();
      setMode("read");
    } else if (e.key === "Tab") {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: en } = el;
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      const block = value.slice(lineStart, en);
      const lines = block.split("\n");
      const changed = e.shiftKey ? lines.map((l) => l.replace(/^ {1,2}/, "")) : lines.map((l) => "  " + l);
      const next = value.slice(0, lineStart) + changed.join("\n") + value.slice(en);
      const delta = changed.join("\n").length - block.length;
      apply(next, Math.max(lineStart, s + (e.shiftKey ? Math.min(0, delta) : 2)), en + delta);
    } else if (e.key === "Enter" && !e.shiftKey) {
      const s = el.selectionStart;
      if (s !== el.selectionEnd) return;
      const lineStart = value.lastIndexOf("\n", s - 1) + 1;
      const line = value.slice(lineStart, s);
      const m = line.match(LIST_RE);
      if (!m) return;
      e.preventDefault();
      const [whole, indent, bullet, space, task] = m;
      if (line.trim() === whole.trim()) {
        // Empty list item: end the list.
        const next = value.slice(0, lineStart) + value.slice(s);
        apply(next, lineStart);
        return;
      }
      const nextBullet = /\d+\./.test(bullet) ? `${parseInt(bullet, 10) + 1}.` : bullet;
      const insert = `\n${indent}${nextBullet}${space}${task ? "[ ] " : ""}`;
      apply(value.slice(0, s) + insert + value.slice(s), s + insert.length);
    }
  };

  return (
    <div className="editor">
      <div className="editor-bar">
        <span className="editor-label">{label}</span>
        <div className="editor-modes" role="group" aria-label="Editor mode">
          <button type="button" className={cx("seg", mode === "write" && "seg-active")} onClick={() => setMode("write")} aria-pressed={mode === "write"}>
            <PenLine size={14} strokeWidth={1.75} aria-hidden /> <span className="seg-label">Write</span>
          </button>
          <button type="button" className={cx("seg", mode === "markdown" && "seg-active")} onClick={() => setMode("markdown")} aria-pressed={mode === "markdown"} title="Edit the raw Markdown">
            <FileCode size={14} strokeWidth={1.75} aria-hidden /> <span className="seg-label">Markdown</span>
          </button>
          <button type="button" className={cx("seg", mode === "read" && "seg-active")} onClick={() => setMode("read")} aria-pressed={mode === "read"}>
            <Eye size={14} strokeWidth={1.75} aria-hidden /> <span className="seg-label">Read</span>
          </button>
        </div>
      </div>
      {mode === "markdown" && (
        <div className="editor-tools" role="toolbar" aria-label="Formatting">
          {tools.map((t, i) =>
            t === "sep" ? (
              <span key={`sep${i}`} className="editor-sep" aria-hidden />
            ) : (
              <button
                key={t.label}
                type="button"
                className="editor-tool"
                aria-label={t.label}
                title={t.label}
                onMouseDown={(e) => e.preventDefault() /* keep the textarea selection */}
                onClick={t.run}
              >
                <t.icon size={15} strokeWidth={1.75} aria-hidden />
              </button>
            ),
          )}
        </div>
      )}
      {mode === "write" ? (
        <Suspense fallback={<div className="block-editor block-editor-loading" style={{ minHeight: minRows * 24 }} aria-busy="true" />}>
          <BlockEditor value={value} onChange={onChange} placeholder={placeholder} label={label} minHeight={minRows * 24} onRead={() => setMode("read")} />
        </Suspense>
      ) : mode === "markdown" ? (
        <textarea
          ref={(el) => {
            ref.current = el;
            if (el) {
              el.style.height = "auto";
              el.style.height = `${el.scrollHeight + 2}px`;
            }
          }}
          className="editor-area"
          value={value}
          rows={minRows}
          placeholder={placeholder}
          aria-label={label}
          spellCheck
          onChange={(e) => {
            onChange(e.target.value);
            e.target.style.height = "auto";
            e.target.style.height = `${e.target.scrollHeight + 2}px`;
          }}
          onKeyDown={onKeyDown}
        />
      ) : value.trim() ? (
        <div className="editor-read" onDoubleClick={() => setMode("write")}>
          <MarkdownView source={value} onToggleTask={onChange} />
        </div>
      ) : (
        <button type="button" className="editor-empty" onClick={() => setMode("write")}>
          Nothing written yet. Click to write.
        </button>
      )}
    </div>
  );
}
