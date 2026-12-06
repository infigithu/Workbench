// Notion-style block editor. Markdown is still what gets stored (see extensions.ts), so notes
// stay portable, searchable and readable in the Read view. Autosave is debounced and flushed on
// blur, unmount and page close.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/core";
import { Bold, Code, ExternalLink, Highlighter, Italic, Link as LinkIcon, Minus, Plus, Strikethrough, Trash2, Underline as UnderlineIcon, Unlink, type LucideIcon } from "lucide-react";
import { buildExtensions, type SlashState } from "./extensions";
import { cleanMarkdown, embedKind, normaliseUrl } from "./helpers";
import { SLASH_ITEMS, type SlashItem } from "./slashItems";
import { imageFileToDataUrl } from "../../lib/images";
import { flushSave } from "../../data/store";
import { useFeedback } from "../feedback";
import { cx } from "../../lib/utils";

export interface BlockEditorProps {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  label?: string;
  /** Called on ⌘/Ctrl+Enter. */
  onRead?: () => void;
  minHeight?: number;
}

// ---------- floating UI helpers ----------
type RectFn = () => DOMRect | null;

/** Positions a `position: fixed` element next to a rect. Done on the DOM node directly (no React state)
 * so it can safely re-run after every render, scroll and resize. */
function useFloatingPosition(ref: RefObject<HTMLElement | null>, getRect: RectFn, prefer: "above" | "below") {
  const getRectRef = useRef(getRect);
  getRectRef.current = getRect;

  const place = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const r = getRectRef.current();
    if (!r) {
      el.style.visibility = "hidden";
      return;
    }
    const m = 8;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    let top = prefer === "above" ? r.top - h - 8 : r.bottom + 6;
    if (prefer === "above" && top < m) top = r.bottom + 8;
    if (prefer === "below" && top + h > window.innerHeight - m) top = Math.max(m, r.top - h - 6);
    const wanted = prefer === "above" ? r.left + r.width / 2 - w / 2 : r.left;
    const left = Math.min(Math.max(m, wanted), Math.max(m, window.innerWidth - w - m));
    el.style.top = `${Math.round(top)}px`;
    el.style.left = `${Math.round(left)}px`;
    el.style.visibility = "visible";
  }, [ref, prefer]);

  useLayoutEffect(place);
  useEffect(() => {
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [place]);
}

function caretRect(editor: Editor): DOMRect | null {
  try {
    const c = editor.view.coordsAtPos(editor.state.selection.from);
    return new DOMRect(c.left, c.top, 1, c.bottom - c.top);
  } catch {
    return null;
  }
}

function selectionRect(editor: Editor): DOMRect | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) return caretRect(editor);
  const sel = window.getSelection();
  if (sel && sel.rangeCount && !sel.isCollapsed && editor.view.dom.contains(sel.anchorNode)) {
    const r = sel.getRangeAt(0).getBoundingClientRect();
    if (r.width || r.height) return r;
  }
  try {
    const a = editor.view.coordsAtPos(from);
    const b = editor.view.coordsAtPos(to);
    const top = Math.min(a.top, b.top);
    return new DOMRect(Math.min(a.left, b.left), top, Math.max(1, Math.abs(b.right - a.left)), Math.max(a.bottom, b.bottom) - top);
  } catch {
    return null;
  }
}

// ---------- slash menu ----------
function SlashMenu({ state, index, onHover }: { state: SlashState; index: number; onHover: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useFloatingPosition(ref, state.getRect, "below");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index, state.items]);

  let lastGroup = "";
  return createPortal(
    <div ref={ref} className="slash-menu" role="listbox" aria-label="Insert a block" onMouseDown={(e) => e.preventDefault()}>
      <div className="slash-list" ref={listRef}>
        {state.items.length === 0 && <div className="slash-empty">No blocks match “{state.query}”</div>}
        {state.items.map((item, i) => {
          const showGroup = !state.query && item.group !== lastGroup;
          lastGroup = item.group;
          return (
            <div key={item.id}>
              {showGroup && <div className="slash-group">{item.group}</div>}
              <button type="button" role="option" aria-selected={i === index} className={cx("slash-item", i === index && "slash-item-active")} onMouseMove={() => onHover(i)} onClick={() => state.run(item)}>
                <span className="slash-icon">
                  <item.icon size={17} strokeWidth={1.75} aria-hidden />
                </span>
                <span className="slash-text">
                  <span className="slash-title">{item.title}</span>
                  <span className="slash-hint">{item.hint}</span>
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}

// ---------- link / embed prompt ----------
interface PromptProps {
  getRect: RectFn;
  placeholder: string;
  submitLabel: string;
  initial?: string;
  /** Returns a clean value to submit, or an error message. */
  validate: (raw: string) => { ok: string } | { error: string };
  onSubmit: (clean: string) => void;
  onCancel: () => void;
  onRemove?: () => void;
}

function UrlPrompt({ getRect, placeholder, submitLabel, initial = "", validate, onSubmit, onCancel, onRemove }: PromptProps) {
  const ref = useRef<HTMLFormElement>(null);
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  useFloatingPosition(ref, getRect, "below");

  useEffect(() => {
    const input = ref.current?.querySelector("input");
    input?.focus();
    input?.select();
  }, []);

  return createPortal(
    <form
      ref={ref}
      className="url-prompt"
     
      onSubmit={(e) => {
        e.preventDefault();
        const r = validate(value);
        if ("error" in r) setError(r.error);
        else onSubmit(r.ok);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          onCancel();
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onCancel();
      }}
    >
      <div className="url-prompt-row">
        <input className="url-prompt-input" value={value} placeholder={placeholder} aria-label={placeholder} onChange={(e) => (setValue(e.target.value), setError(""))} spellCheck={false} autoComplete="off" />
        <button type="submit" className="btn btn-primary btn-sm">
          {submitLabel}
        </button>
        {onRemove && (
          <button type="button" className="editor-tool" aria-label="Remove link" title="Remove link" onClick={onRemove}>
            <Unlink size={15} strokeWidth={1.75} aria-hidden />
          </button>
        )}
      </div>
      {error && <p className="url-prompt-error">{error}</p>}
    </form>,
    document.body,
  );
}

// ---------- selection toolbar ----------
interface UiState {
  focused: boolean;
  from: number;
  to: number;
  empty: boolean;
  nodeSel: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  highlight: boolean;
  code: boolean;
  link: boolean;
  href: string;
  inTable: boolean;
  inCodeBlock: boolean;
}

function Bubble({ editor, ui, onLink }: { editor: Editor; ui: UiState; onLink: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useFloatingPosition(ref, () => selectionRect(editor), "above");

  const marks: { icon: LucideIcon; label: string; active: boolean; run: () => void }[] = [
    { icon: Bold, label: "Bold (⌘B)", active: ui.bold, run: () => editor.chain().focus().toggleBold().run() },
    { icon: Italic, label: "Italic (⌘I)", active: ui.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { icon: UnderlineIcon, label: "Underline (⌘U)", active: ui.underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { icon: Strikethrough, label: "Strikethrough", active: ui.strike, run: () => editor.chain().focus().toggleStrike().run() },
    { icon: Highlighter, label: "Highlight", active: ui.highlight, run: () => editor.chain().focus().toggleHighlight().run() },
    { icon: Code, label: "Inline code (⌘E)", active: ui.code, run: () => editor.chain().focus().toggleCode().run() },
  ];

  // A collapsed cursor inside a link shows the link actions instead of the formatting row.
  if (ui.empty) {
    return createPortal(
      <div ref={ref} className="bubble bubble-link" onMouseDown={(e) => e.preventDefault()}>
        <a className="bubble-href" href={ui.href} target="_blank" rel="noopener noreferrer" title={ui.href}>
          {ui.href}
        </a>
        <button type="button" className="editor-tool" aria-label="Open link" title="Open link" onClick={() => window.open(ui.href, "_blank", "noopener,noreferrer")}>
          <ExternalLink size={15} strokeWidth={1.75} aria-hidden />
        </button>
        <button type="button" className="editor-tool" aria-label="Edit link" title="Edit link" onClick={onLink}>
          <LinkIcon size={15} strokeWidth={1.75} aria-hidden />
        </button>
        <button type="button" className="editor-tool" aria-label="Remove link" title="Remove link" onClick={() => editor.chain().focus().extendMarkRange("link").unsetLink().run()}>
          <Unlink size={15} strokeWidth={1.75} aria-hidden />
        </button>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div ref={ref} className="bubble" role="toolbar" aria-label="Format selected text" onMouseDown={(e) => e.preventDefault()}>
      {marks.map((m) => (
        <button key={m.label} type="button" className={cx("editor-tool", m.active && "editor-tool-on")} aria-label={m.label} aria-pressed={m.active} title={m.label} onClick={m.run}>
          <m.icon size={15} strokeWidth={1.75} aria-hidden />
        </button>
      ))}
      <span className="editor-sep" aria-hidden />
      <button type="button" className={cx("editor-tool", ui.link && "editor-tool-on")} aria-label="Link (⌘⇧K)" aria-pressed={ui.link} title="Link (⌘⇧K)" onClick={onLink}>
        <LinkIcon size={15} strokeWidth={1.75} aria-hidden />
      </button>
    </div>,
    document.body,
  );
}

// ---------- the editor ----------
type Prompt = { kind: "link" } | { kind: "embed" };

export default function BlockEditor({ value, onChange, placeholder = "Write something…", label = "Content", onRead, minHeight = 180 }: BlockEditorProps) {
  const { toast } = useFeedback();
  const fileInput = useRef<HTMLInputElement>(null);
  const [slash, setSlash] = useState<SlashState | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  // Latest callbacks for the editor (which is created once).
  const live = useRef({ onChange, onRead, toast });
  live.current = { onChange, onRead, toast };
  const slashRef = useRef<SlashState | null>(null);
  const indexRef = useRef(0);
  const editorRef = useRef<Editor | null>(null);

  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEmitted = useRef(value);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const ed = editorRef.current;
    if (!dirty.current || !ed || ed.isDestroyed) return;
    dirty.current = false;
    const md = cleanMarkdown((ed.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown());
    if (md === lastEmitted.current) return;
    lastEmitted.current = md;
    live.current.onChange(md);
  }, []);

  const setIdx = (n: number) => {
    indexRef.current = n;
    setSlashIndex(n);
  };

  const insertImage = useCallback(async (file: File, at?: number) => {
    const ed = editorRef.current;
    if (!ed) return;
    try {
      const src = await imageFileToDataUrl(file);
      const alt = file.name.replace(/\.[^.]+$/, "").slice(0, 60) || "image";
      const chain = ed.chain().focus();
      (at === undefined ? chain.setImage({ src, alt }) : chain.insertContentAt(at, { type: "image", attrs: { src, alt } })).run();
    } catch (err) {
      live.current.toast(err instanceof Error ? err.message : "Could not add that image.");
    }
  }, []);

  const insertEmbed = useCallback((url: string) => {
    const ed = editorRef.current;
    if (!ed) return false;
    const kind = embedKind(url);
    if (!kind) return false;
    const clean = normaliseUrl(url);
    if (kind === "video") ed.chain().focus().insertContent({ type: "embed", attrs: { src: clean } }).run();
    else ed.chain().focus().setImage({ src: clean, alt: "" }).run();
    return true;
  }, []);

  const openLinkPrompt = useCallback(() => {
    const ed = editorRef.current;
    if (!ed) return;
    if (ed.state.selection.empty && !ed.isActive("link")) {
      live.current.toast("Select some text first, then add a link.");
      return;
    }
    setPrompt({ kind: "link" });
  }, []);

  const extensions = useMemo(
    () =>
      buildExtensions({
        placeholder,
        slash: {
          onState: (s) => {
            const prev = slashRef.current;
            slashRef.current = s;
            if (!s || !prev || prev.query !== s.query) {
              indexRef.current = 0;
              setSlashIndex(0);
            }
            setSlash(s);
          },
          onKey: (event) => {
            const s = slashRef.current;
            if (!s) return false;
            const n = s.items.length;
            if (event.key === "ArrowDown" && n) {
              setIdx((indexRef.current + 1) % n);
              return true;
            }
            if (event.key === "ArrowUp" && n) {
              setIdx((indexRef.current - 1 + n) % n);
              return true;
            }
            if ((event.key === "Enter" || event.key === "Tab") && n) {
              s.run(s.items[Math.min(indexRef.current, n - 1)]);
              return true;
            }
            return false;
          },
          runItem: (item: SlashItem, editor, range) =>
            item.run({
              editor,
              range,
              pickImage: () => fileInput.current?.click(),
              askEmbed: () => setPrompt({ kind: "embed" }),
            }),
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const editor = useEditor({
    extensions,
    content: value,
    immediatelyRender: true,
    shouldRerenderOnTransaction: false,
    onUpdate: () => {
      dirty.current = true;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 250);
    },
    onBlur: () => flush(),
    editorProps: {
      attributes: { class: "prose block-editor-content", role: "textbox", "aria-multiline": "true", "aria-label": label, spellcheck: "true" },
      handleKeyDown: (_view, event) => {
        const mod = event.metaKey || event.ctrlKey;
        if (mod && event.shiftKey && event.key.toLowerCase() === "k") {
          event.preventDefault();
          event.stopPropagation();
          openLinkPrompt();
          return true;
        }
        if (mod && event.key === "Enter" && live.current.onRead) {
          event.preventDefault();
          live.current.onRead();
          return true;
        }
        return false;
      },
      handlePaste: (view, event) => {
        const data = event.clipboardData;
        if (!data) return false;
        const images = [...data.files].filter((f) => f.type.startsWith("image/"));
        if (images.length) {
          event.preventDefault();
          images.forEach((f) => void insertImage(f));
          return true;
        }
        const text = data.getData("text/plain").trim();
        const { $from, empty } = view.state.selection;
        // A bare video/image URL pasted on an empty line becomes an embed; elsewhere it stays a link.
        if (text && !/\s/.test(text) && empty && $from.parent.type.name === "paragraph" && $from.parent.content.size === 0 && embedKind(text)) {
          event.preventDefault();
          return insertEmbed(text);
        }
        return false;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const images = [...(event.dataTransfer?.files ?? [])].filter((f) => f.type.startsWith("image/"));
        if (!images.length) return false;
        event.preventDefault();
        const at = view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos;
        images.forEach((f) => void insertImage(f, at));
        return true;
      },
    },
  });
  editorRef.current = editor;

  // Pick up changes made outside the editor (e.g. a template applied elsewhere).
  useEffect(() => {
    if (!editor || editor.isDestroyed || value === lastEmitted.current) return;
    lastEmitted.current = value;
    dirty.current = false;
    editor.commands.setContent(value, { emitUpdate: false });
  }, [value, editor]);

  // Never lose typing: flush when leaving the page or tab and when this editor goes away.
  useEffect(() => {
    const onHide = () => {
      flush();
      flushSave();
    };
    const onVisibility = () => document.visibilityState === "hidden" && onHide();
    window.addEventListener("beforeunload", onHide);
    window.addEventListener("pagehide", onHide);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("beforeunload", onHide);
      window.removeEventListener("pagehide", onHide);
      document.removeEventListener("visibilitychange", onVisibility);
      flush();
    };
  }, [flush]);

  const ui = useEditorState({
    editor,
    selector: ({ editor: e }): UiState | null =>
      e
        ? {
            focused: e.isFocused,
            from: e.state.selection.from,
            to: e.state.selection.to,
            empty: e.state.selection.empty,
            nodeSel: e.state.selection instanceof NodeSelection,
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            underline: e.isActive("underline"),
            strike: e.isActive("strike"),
            highlight: e.isActive("highlight"),
            code: e.isActive("code"),
            link: e.isActive("link"),
            href: (e.getAttributes("link").href as string | undefined) ?? "",
            inTable: e.isActive("table"),
            inCodeBlock: e.isActive("codeBlock"),
          }
        : null,
  });

  const slashItems = slash?.items ?? SLASH_ITEMS;
  const showBubble = !!editor && !!ui && !prompt && !slash && ui.focused && !ui.nodeSel && !ui.inCodeBlock && (ui.empty ? ui.link && !!ui.href : true);

  if (!editor) return <div className="block-editor" style={{ minHeight }} />;

  return (
    <div className="block-editor" style={{ ["--editor-min" as string]: `${minHeight}px` }}>
      {ui?.inTable && (
        <div className="editor-tools" role="toolbar" aria-label="Table">
          {[
            { label: "Row", icon: Plus, run: () => editor.chain().focus().addRowAfter().run() },
            { label: "Column", icon: Plus, run: () => editor.chain().focus().addColumnAfter().run() },
            { label: "Row", icon: Minus, run: () => editor.chain().focus().deleteRow().run() },
            { label: "Column", icon: Minus, run: () => editor.chain().focus().deleteColumn().run() },
          ].map((b, i) => (
            <button key={i} type="button" className="editor-chip" onMouseDown={(e) => e.preventDefault()} onClick={b.run} aria-label={`${i < 2 ? "Add" : "Delete"} ${b.label.toLowerCase()}`}>
              <b.icon size={13} strokeWidth={2} aria-hidden /> {b.label}
            </button>
          ))}
          <button type="button" className="editor-chip editor-chip-danger" onMouseDown={(e) => e.preventDefault()} onClick={() => editor.chain().focus().deleteTable().run()} aria-label="Delete table">
            <Trash2 size={13} strokeWidth={2} aria-hidden /> Table
          </button>
        </div>
      )}
      <EditorContent editor={editor} />
      <p className="block-editor-hint">
        Type <kbd>/</kbd> for blocks · select text to format · paste or drop images
      </p>

      {slash && <SlashMenu state={slash} index={Math.min(slashIndex, Math.max(0, slashItems.length - 1))} onHover={setIdx} />}
      {showBubble && ui && <Bubble editor={editor} ui={ui} onLink={openLinkPrompt} />}

      {prompt?.kind === "link" && (
        <UrlPrompt
          getRect={() => selectionRect(editor)}
          placeholder="Paste or type a link"
          submitLabel="Apply"
          initial={ui?.href ?? ""}
          validate={(raw) => {
            const url = normaliseUrl(raw);
            return url ? { ok: url } : { error: "Enter a valid web address, like example.com" };
          }}
          onSubmit={(url) => {
            editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
            setPrompt(null);
          }}
          onCancel={() => {
            setPrompt(null);
            editor.commands.focus();
          }}
          onRemove={ui?.link ? () => (editor.chain().focus().extendMarkRange("link").unsetLink().run(), setPrompt(null)) : undefined}
        />
      )}
      {prompt?.kind === "embed" && (
        <UrlPrompt
          getRect={() => caretRect(editor)}
          placeholder="Paste a YouTube, Vimeo, video or image link"
          submitLabel="Embed"
          validate={(raw) => (embedKind(raw) ? { ok: raw } : { error: "That isn't a video or image link we can embed." })}
          onSubmit={(url) => {
            insertEmbed(url);
            setPrompt(null);
          }}
          onCancel={() => {
            setPrompt(null);
            editor.commands.focus();
          }}
        />
      )}

      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          [...(e.target.files ?? [])].forEach((f) => void insertImage(f));
          e.target.value = "";
        }}
      />
    </div>
  );
}
