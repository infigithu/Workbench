import { marked } from "marked";
import DOMPurify from "dompurify";

marked.setOptions({ gfm: true, breaks: false });

let hooked = false;
function ensureHooks() {
  if (hooked || typeof window === "undefined") return;
  hooked = true;
  DOMPurify.addHook("afterSanitizeAttributes", (node) => {
    if (node instanceof Element && node.tagName === "A") {
      const href = node.getAttribute("href") ?? "";
      if (/^https?:/i.test(href)) {
        node.setAttribute("target", "_blank");
        node.setAttribute("rel", "noopener noreferrer");
      }
    }
  });
}

/** Markdown → sanitised HTML. Task-list checkboxes get data-task="n" so they can be toggled. */
export function renderMarkdown(md: string): string {
  ensureHooks();
  let n = 0;
  const html = (marked.parse(md || "", { async: false }) as string).replace(
    /<input (checked="" )?disabled="" type="checkbox">/g,
    (_m, checked) => `<input type="checkbox" data-task="${n++}"${checked ? " checked" : ""}>`,
  );
  return DOMPurify.sanitize(html, { ADD_ATTR: ["target", "data-task"] });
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
