// TipTap extensions for the block editor. Markdown stays the storage format, so every custom
// block here reads and writes the same syntax the Read view already understands:
//   callout  → "> [!TIP]\n> text"      highlight → "==text=="      embed → a bare video URL line
import { Extension, mergeAttributes, Node, type Editor, type Range } from "@tiptap/core";
import Suggestion, { type SuggestionKeyDownProps, type SuggestionProps } from "@tiptap/suggestion";
import { PluginKey } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import Highlight from "@tiptap/extension-highlight";
import { Placeholder } from "@tiptap/extension-placeholder";
import { Markdown } from "tiptap-markdown";
import markdownItMark from "markdown-it-mark";
import { isImageUrl, isVideoUrl, videoEmbedSrc } from "../../lib/media";
import { filterSlashItems, type SlashItem } from "./slashItems";

// ---------- Callout ----------
export const CALLOUT_KINDS = ["note", "tip", "important", "warning", "caution"] as const;
export type CalloutKind = (typeof CALLOUT_KINDS)[number];
const CALLOUT_TITLES: Record<CalloutKind, string> = { note: "Note", tip: "Tip", important: "Important", warning: "Warning", caution: "Caution" };
const MARKER_RE = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>|\n)?/i;

/** Turns `<blockquote><p>[!TIP]…` (what markdown-it makes) into `<div data-callout="tip">`. */
export function upgradeCalloutQuotes(root: ParentNode) {
  root.querySelectorAll("blockquote").forEach((quote) => {
    const first = quote.firstElementChild;
    if (!first || first.tagName !== "P") return;
    const m = MARKER_RE.exec(first.innerHTML);
    if (!m) return;
    const box = quote.ownerDocument.createElement("div");
    box.setAttribute("data-callout", m[1].toLowerCase());
    const rest = first.innerHTML.slice(m[0].length);
    if (rest.trim()) first.innerHTML = rest;
    else first.remove();
    while (quote.firstChild) box.appendChild(quote.firstChild);
    if (!box.querySelector("p, ul, ol, pre, table, blockquote, h1, h2, h3, h4, h5, h6, hr")) box.appendChild(quote.ownerDocument.createElement("p"));
    quote.replaceWith(box);
  });
}

export const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "block+",
  defining: true,
  addAttributes() {
    return {
      kind: {
        default: "tip",
        parseHTML: (el) => {
          const k = (el.getAttribute("data-callout") ?? "tip").toLowerCase();
          return (CALLOUT_KINDS as readonly string[]).includes(k) ? k : "tip";
        },
        renderHTML: (attrs) => ({ "data-callout": attrs.kind }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-callout]" }];
  },
  renderHTML({ node, HTMLAttributes }) {
    const kind = node.attrs.kind as CalloutKind;
    return ["div", mergeAttributes(HTMLAttributes, { class: `callout-box callout-${kind}`, "data-title": CALLOUT_TITLES[kind] ?? "Tip" }), 0];
  },
  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.wrapBlock("> ", null, node, () => {
            state.write(`[!${String(node.attrs.kind).toUpperCase()}]`);
            state.ensureNewLine();
            state.renderContent(node);
          });
        },
        parse: {
          updateDOM(element: HTMLElement) {
            upgradeCalloutQuotes(element);
          },
        },
      },
    };
  },
});

// ---------- Embed (video, stored as a bare URL on its own line) ----------
const URL_ONLY_RE = /^https?:\/\/\S+$/i;

/** Paragraphs that contain only a video/image URL become embeds, matching how the Read view treats them. */
export function upgradeBareMediaLinks(root: ParentNode) {
  root.querySelectorAll("p").forEach((p) => {
    let url = "";
    const kids = [...p.childNodes];
    if (kids.length === 1 && kids[0].nodeType === 3) url = (kids[0].textContent ?? "").trim();
    else if (kids.length === 1 && kids[0] instanceof Element && kids[0].tagName === "A") {
      const href = kids[0].getAttribute("href") ?? "";
      if ((kids[0].textContent ?? "").trim() === href) url = href;
    }
    if (!url || !URL_ONLY_RE.test(url)) return;
    const doc = p.ownerDocument;
    if (isVideoUrl(url)) {
      const div = doc.createElement("div");
      div.setAttribute("data-embed", url);
      p.replaceWith(div);
    } else if (isImageUrl(url)) {
      const img = doc.createElement("img");
      img.setAttribute("src", url);
      p.replaceWith(img);
    }
  });
}

export const Embed = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { src: { default: "" } };
  },
  parseHTML() {
    return [
      {
        tag: "div[data-embed]",
        getAttrs: (el) => {
          const src = (el as HTMLElement).getAttribute("data-embed") ?? "";
          return isVideoUrl(src) ? { src } : false;
        },
      },
    ];
  },
  renderHTML({ node }) {
    const src = String(node.attrs.src);
    const frame = videoEmbedSrc(src);
    if (frame) {
      return [
        "div",
        { class: "embed embed-video", "data-embed": src },
        ["iframe", { src: frame, title: "Embedded video", loading: "lazy", sandbox: "allow-scripts allow-same-origin allow-presentation allow-popups", referrerpolicy: "strict-origin-when-cross-origin" }],
      ];
    }
    return ["div", { class: "embed", "data-embed": src }, ["video", { src, controls: "true", preload: "metadata" }]];
  },
  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          state.write(String(node.attrs.src));
          state.closeBlock(node);
        },
        parse: {
          updateDOM(element: HTMLElement) {
            upgradeBareMediaLinks(element);
          },
        },
      },
    };
  },
});

// ---------- Image + to-do list: block-level markdown output ----------
/** Images are always their own block, so they must end the block (otherwise the next block glues on). */
export const BlockImage = Image.extend({
  addStorage() {
    return {
      markdown: {
        serialize(state: any, node: any) {
          const title = node.attrs.title ? ` "${String(node.attrs.title).replace(/"/g, '\\"')}"` : "";
          state.write(`![${state.esc(node.attrs.alt || "")}](${String(node.attrs.src).replace(/[()]/g, "\\$&")}${title})`);
          state.closeBlock(node);
        },
        parse: {},
      },
    };
  },
});

/** Task lists have no "tight" attribute by default, so they were written with blank lines between items. */
export const TightTaskList = TaskList.extend({
  addAttributes() {
    return { ...this.parent?.(), tight: { default: true, rendered: false } };
  },
});

// ---------- Highlight keeps the ==mark== syntax ----------
export const MarkHighlight = Highlight.extend({
  addStorage() {
    return {
      markdown: {
        serialize: { open: "==", close: "==", mixable: true, expelEnclosingWhitespace: true },
        parse: {
          setup(md: { use: (plugin: unknown) => void }) {
            md.use(markdownItMark);
          },
        },
      },
    };
  },
});

// ---------- "/" menu ----------
export interface SlashState {
  items: SlashItem[];
  query: string;
  range: Range;
  getRect: () => DOMRect | null;
  run: (item: SlashItem) => void;
}

export interface SlashOptions {
  /** Called whenever the menu opens, changes or closes (null). */
  onState: (state: SlashState | null) => void;
  /** Called for key presses while the menu is open; return true when handled. */
  onKey: (event: KeyboardEvent) => boolean;
  /** Runs the chosen item (the host supplies the image and embed callbacks). */
  runItem: (item: SlashItem, editor: Editor, range: Range) => void;
}

const slashKey = new PluginKey("workbenchSlash");

export const SlashCommand = Extension.create<SlashOptions>({
  name: "slashCommand",
  addOptions() {
    return { onState: () => {}, onKey: () => false, runItem: () => {} };
  },
  addProseMirrorPlugins() {
    const { onState, onKey, runItem } = this.options;
    const push = (p: SuggestionProps<SlashItem, SlashItem>) =>
      onState({ items: p.items, query: p.query, range: p.range, getRect: () => p.clientRect?.() ?? null, run: (item) => p.command(item) });
    return [
      Suggestion<SlashItem, SlashItem>({
        editor: this.editor,
        pluginKey: slashKey,
        char: "/",
        startOfLine: false,
        allowSpaces: false,
        allow: ({ state, range }) => !state.doc.resolve(range.from).parent.type.spec.code,
        items: ({ query }) => filterSlashItems(query),
        command: ({ editor, range, props }) => runItem(props, editor, range),
        render: () => ({
          onStart: push,
          onUpdate: push,
          onKeyDown: ({ event }: SuggestionKeyDownProps) => onKey(event),
          onExit: () => onState(null),
        }),
      }),
    ];
  },
});

// ---------- Everything together ----------
export function buildExtensions(opts: { placeholder: string; slash: SlashOptions }) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: { openOnClick: false, autolink: true, linkOnPaste: true, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } },
    }),
    TightTaskList,
    TaskItem.configure({ nested: true }),
    Table.configure({ resizable: false }),
    TableRow,
    TableHeader,
    TableCell,
    BlockImage.configure({ allowBase64: true, HTMLAttributes: { loading: "lazy", referrerpolicy: "no-referrer" } }),
    MarkHighlight,
    Callout,
    Embed,
    Placeholder.configure({
      showOnlyCurrent: true,
      placeholder: ({ editor, node }) => (node.type.name === "heading" ? "Heading" : editor.isEmpty ? opts.placeholder : "Type '/' for commands"),
    }),
    Markdown.configure({ html: true, tightLists: true, linkify: false, breaks: false, transformPastedText: true, transformCopiedText: false }),
    SlashCommand.configure(opts.slash),
  ];
}
