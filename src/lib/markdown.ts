import { marked, type Tokens } from "marked";
import DOMPurify from "dompurify";
import { isImageUrl, videoEmbedSrc } from "./media";

// ---------- tiny code highlighter (no dependency) ----------
const KEYWORDS = new Set(
  (
    "const let var function return if else for while do switch case break continue new class extends import export from default async await try catch finally throw typeof instanceof in of " +
    "def lambda pass elif yield with as global nonlocal not and or is None True False self print " +
    "true false null undefined this super interface type enum implements public private protected static readonly void " +
    "fn mut pub struct impl trait use mod match loop where func package go defer chan select range map " +
    "SELECT FROM WHERE INSERT INTO UPDATE DELETE JOIN LEFT RIGHT ON GROUP BY ORDER LIMIT AND OR NOT NULL CREATE TABLE " +
    "echo export cd sudo npm npx git"
  ).split(" "),
);

const TOKEN_RE =
  /(\/\*[\s\S]*?\*\/|\/\/[^\n]*|#(?![0-9a-fA-F]{3,6}\b)[^\n]*|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Wraps comments, strings, numbers and keywords in spans. Input is raw code; output is safe HTML. */
export function highlight(code: string, lang: string): string {
  const hashComments = /^(py|python|sh|bash|zsh|shell|rb|ruby|yaml|yml|toml|r)$/i.test(lang);
  let out = "";
  let last = 0;
  for (const m of code.matchAll(TOKEN_RE)) {
    const [whole, comment, str, num, word] = m;
    const at = m.index ?? 0;
    out += escapeHtml(code.slice(last, at));
    last = at + whole.length;
    if (comment && (comment[0] !== "#" || hashComments)) out += `<span class="tok-com">${escapeHtml(comment)}</span>`;
    else if (comment) {
      // "#" in a language without hash comments: emit as plain text and keep scanning after it.
      out += escapeHtml("#");
      last = at + 1;
    } else if (str) out += `<span class="tok-str">${escapeHtml(str)}</span>`;
    else if (num) out += `<span class="tok-num">${num}</span>`;
    else if (word && KEYWORDS.has(word)) out += `<span class="tok-kw">${word}</span>`;
    else out += escapeHtml(whole);
  }
  return out + escapeHtml(code.slice(last));
}

// ---------- marked setup ----------
const CALLOUTS: Record<string, string> = { NOTE: "Note", TIP: "Tip", IMPORTANT: "Important", WARNING: "Warning", CAUTION: "Caution" };

marked.use({
  gfm: true,
  breaks: false,
  extensions: [
    {
      name: "mark",
      level: "inline",
      start: (src: string) => src.indexOf("=="),
      tokenizer(src: string) {
        const m = /^==(?!\s)([^=\n]+?)==/.exec(src);
        if (m) return { type: "mark", raw: m[0], text: m[1], tokens: this.lexer.inlineTokens(m[1]) };
        return undefined;
      },
      renderer(token) {
        return `<mark>${this.parser.parseInline((token as unknown as { tokens: Tokens.Generic[] }).tokens)}</mark>`;
      },
    },
  ],
  renderer: {
    code({ text, lang }: Tokens.Code) {
      const language = (lang ?? "").trim().split(/\s+/)[0].toLowerCase();
      const label = language || "text";
      return `<div class="code-block" data-lang="${escapeHtml(label)}"><div class="code-head"><span class="code-lang">${escapeHtml(label)}</span><button type="button" class="code-copy" data-copy="1">Copy</button></div><pre><code>${highlight(text, language)}</code></pre></div>\n`;
    },
  },
});

// ---------- sanitising ----------
const EMBED_HOSTS = /^https:\/\/(www\.youtube-nocookie\.com\/embed\/|player\.vimeo\.com\/video\/)/;

let hooked = false;
function ensureHooks() {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  DOMPurify.addHook("uponSanitizeElement", (node, data) => {
    if (data.tagName === "iframe" && node instanceof Element) {
      const src = node.getAttribute("src") ?? "";
      if (!EMBED_HOSTS.test(src)) node.parentNode?.removeChild(node);
    }
  });
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (!(node instanceof Element)) return;
    if (node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (/^https?:/i.test(href)) {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
    if (node.tagName === "IMG") {
      node.setAttribute("loading", "lazy");
      node.setAttribute("referrerpolicy", "no-referrer");
    }
    if (node.tagName === "IFRAME") {
      node.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
      node.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    }
  });
}

/** A paragraph that is only a link becomes an embed when it points at an image or video. */
function embedBareLinks(html: string): string {
  return html.replace(/<p><a href="([^"]+)">([^<]+)<\/a><\/p>/g, (whole, href: string, text: string) => {
    const url = href.replace(/&amp;/g, "&");
    if (text.replace(/&amp;/g, "&") !== url) return whole;
    const iframe = videoEmbedSrc(url);
    if (iframe) return `<div class="embed embed-video"><iframe src="${iframe}" title="Embedded video" allowfullscreen loading="lazy"></iframe></div>`;
    if (/\.(mp4|webm|mov|ogg|m4v)(\?|$)/i.test(url)) return `<div class="embed"><video src="${href}" controls preload="metadata"></video></div>`;
    if (isImageUrl(url)) return `<p><img src="${href}" alt=""></p>`;
    return whole;
  });
}

/** GitHub-style callouts: "> [!TIP]" on the first line of a quote. */
function callouts(html: string): string {
  return html.replace(/<blockquote>\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br>|\n)?/g, (_m, kind: string) => {
    const k = kind.toLowerCase();
    return `<blockquote class="callout-box callout-${k}"><p class="callout-title">${CALLOUTS[kind]}</p><p>`;
  });
}

/** Markdown → HTML before sanitising (exported for tests; always use renderMarkdown in the UI). */
export function markdownToHtml(md: string): string {
  let n = 0;
  let html = (marked.parse(md || "", { async: false }) as string).replace(
    /<input (checked="" )?disabled="" type="checkbox">/g,
    (_m, checked) => `<input type="checkbox" data-task="${n++}"${checked ? " checked" : ""}>`,
  );
  return callouts(embedBareLinks(html));
}

/** Markdown → sanitised HTML. Task-list checkboxes get data-task="n" so they can be toggled. */
export function renderMarkdown(md: string): string {
  ensureHooks();
  return DOMPurify.sanitize(markdownToHtml(md), {
    ADD_TAGS: ["iframe", "video"],
    ADD_ATTR: ["target", "data-task", "data-copy", "data-lang", "allowfullscreen", "controls", "preload", "loading", "referrerpolicy", "sandbox"],
  });
}

const TASK_RE = /^(\s*(?:[-*+]|\d+\.)\s+)\[( |x|X)\]/gm;

/** Flips the n-th "- [ ]" task in the markdown source. */
export function toggleTaskInMarkdown(md: string, index: number): string {
  let i = 0;
  return md.replace(TASK_RE, (match, prefix: string, mark: string) => {
    if (i++ !== index) return match;
    return `${prefix}[${mark === " " ? "x" : " "}]`;
  });
}
