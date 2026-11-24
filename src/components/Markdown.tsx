// Markdown editor (write) + renderer (read). Plain-text markdown is the storage format,
// so content stays portable to any future database or Notion.
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Eye, PenLine } from "lucide-react";
import { renderMarkdown, toggleTaskInMarkdown } from "../lib/markdown";
import { cx } from "../lib/utils";

export function MarkdownView({ source, onToggleTask, className }: { source: string; onToggleTask?: (next: string) => void; className?: string }) {
  const html = useMemo(() => renderMarkdown(source), [source]);
  return (
    <div
      className={cx("prose", className)}
      onClick={(e) => {
        const el = e.target as HTMLElement;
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
  const [mode, setMode] = useState<"write" | "read">(preferRead && value.trim() ? "read" : "write");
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
      const { selectionStart: s, selectionEnd: en } = el;
      const text = value.slice(s, en) || "link";
      const next = value.slice(0, s) + `[${text}](https://)` + value.slice(en);
      const urlStart = s + text.length + 3;
      apply(next, urlStart, urlStart + 8);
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
            <PenLine size={14} strokeWidth={1.75} aria-hidden /> Write
          </button>
          <button type="button" className={cx("seg", mode === "read" && "seg-active")} onClick={() => setMode("read")} aria-pressed={mode === "read"}>
            <Eye size={14} strokeWidth={1.75} aria-hidden /> Read
          </button>
        </div>
      </div>
      {mode === "write" ? (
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
