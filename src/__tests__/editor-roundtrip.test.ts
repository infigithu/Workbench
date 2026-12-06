// @vitest-environment jsdom
// Notes are stored as Markdown. These tests load Markdown into the real block editor and read it back,
// so an edit in Write mode can't silently change how a note looks in Read mode.
import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { buildExtensions } from "../components/editor/extensions";
import { cleanMarkdown } from "../components/editor/helpers";
import { markdownToHtml } from "../lib/markdown";

const editors: Editor[] = [];
function roundTrip(md: string): string {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const editor = new Editor({
    element: el,
    content: md,
    extensions: buildExtensions({ placeholder: "", slash: { onState: () => {}, onKey: () => false, runItem: () => {} } }),
  });
  editors.push(editor);
  return cleanMarkdown((editor.storage as unknown as { markdown: { getMarkdown(): string } }).markdown.getMarkdown());
}

afterEach(() => {
  editors.splice(0).forEach((e) => e.destroy());
  document.body.innerHTML = "";
});

describe("block editor markdown round trip", () => {
  const cases: Record<string, string> = {
    headings: "# One\n\n## Two\n\n### Three",
    marks: "Some **bold**, *italic*, ~~gone~~, `code` and ==marked== text.",
    underline: "Plain <u>underlined</u> text.",
    lists: "- a\n- b\n  - nested\n\n1. first\n2. second",
    tasks: "- [x] done\n- [ ] open",
    callout: "> [!WARNING]\n> Careful here",
    callout_multi: "> [!TIP]\n> First\n>\n> Second",
    quote: "> just a quote",
    code: "```js\nconst a = 1;\n```",
    divider: "Above\n\n---\n\nBelow",
    table: "| H1 | H2 |\n| --- | --- |\n| a | b |",
    link: "See [the docs](https://example.com) now.",
    video: "https://youtu.be/dQw4w9WgXcQ",
    image_then_code: "![pic](https://example.com/a.png)\n\n```js\nx\n```",
    snake_case: "A snake_case_word stays readable.",
  };

  for (const [name, md] of Object.entries(cases)) {
    it(`keeps ${name}`, () => {
      expect(roundTrip(md)).toBe(md);
    });
  }

  it("turns a bare image URL line into an image", () => {
    expect(roundTrip("https://example.com/a.png")).toBe("![](https://example.com/a.png)");
  });

  it("renders the same callout the Read view shows", () => {
    expect(markdownToHtml(roundTrip("> [!TIP]\n> Nice"))).toContain("callout-tip");
  });

  it("does not turn a normal link on its own line into an embed", () => {
    expect(roundTrip("https://example.com/article")).toContain("example.com/article");
    expect(roundTrip("https://example.com/article")).not.toContain("![");
  });

  it("keeps embedded pictures intact", () => {
    const md = "![shot](data:image/webp;base64,AAAA+BBBB/CCCC==)";
    expect(roundTrip(md)).toBe(md);
  });

  it("returns an empty note as empty", () => {
    expect(roundTrip("")).toBe("");
  });
});
