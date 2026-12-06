import { describe, expect, it } from "vitest";
import { cleanMarkdown, embedKind, normaliseUrl } from "../components/editor/helpers";
import { SLASH_ITEMS, filterSlashItems } from "../components/editor/slashItems";
import { fitWithin } from "../lib/images";
import { excerpt, stripEmbeddedImages } from "../lib/utils";

describe("normaliseUrl", () => {
  it("accepts web addresses and adds https when missing", () => {
    expect(normaliseUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(normaliseUrl(" example.org ")).toBe("https://example.org");
    expect(normaliseUrl("localhost:5173/x")).toBe("https://localhost:5173/x");
    expect(normaliseUrl("mailto:a@b.co")).toBe("mailto:a@b.co");
  });
  it("rejects dangerous or invalid input", () => {
    expect(normaliseUrl("javascript:alert(1)")).toBe("");
    expect(normaliseUrl("data:text/html,hi")).toBe("");
    expect(normaliseUrl("two words")).toBe("");
    expect(normaliseUrl("nodots")).toBe("");
    expect(normaliseUrl("")).toBe("");
  });
});

describe("embedKind", () => {
  it("recognises video and image links only", () => {
    expect(embedKind("https://youtu.be/dQw4w9WgXcQ")).toBe("video");
    expect(embedKind("vimeo.com/76979871")).toBe("video");
    expect(embedKind("https://example.com/clip.mp4")).toBe("video");
    expect(embedKind("https://example.com/pic.png")).toBe("image");
    expect(embedKind("https://example.com/article")).toBe("");
    expect(embedKind("javascript:alert(1)")).toBe("");
  });
});

describe("cleanMarkdown", () => {
  it("trims trailing blank space and non-breaking spaces", () => {
    expect(cleanMarkdown("a b\n\n\n")).toBe("a b");
  });
});

describe("slash menu filtering", () => {
  it("lists everything for an empty query", () => {
    expect(filterSlashItems("")).toHaveLength(SLASH_ITEMS.length);
  });
  it("ranks title matches before keyword matches", () => {
    expect(filterSlashItems("head")[0].id).toBe("h1");
    expect(filterSlashItems("todo")[0].id).toBe("todo");
    expect(filterSlashItems("youtube")[0].id).toBe("embed");
    expect(filterSlashItems("```")[0].id).toBe("code");
  });
  it("returns nothing when nothing matches", () => {
    expect(filterSlashItems("zzzz")).toEqual([]);
  });
  it("has the blocks the product promises", () => {
    const ids = SLASH_ITEMS.map((i) => i.id);
    for (const id of ["h1", "h2", "h3", "bullet", "numbered", "todo", "quote", "code", "image", "table", "divider", "callout"]) expect(ids).toContain(id);
  });
});

describe("image sizing", () => {
  it("scales the longest edge down and never up", () => {
    expect(fitWithin(2800, 1400, 1400)).toEqual({ width: 1400, height: 700 });
    expect(fitWithin(600, 900, 1400)).toEqual({ width: 600, height: 900 });
    expect(fitWithin(1000, 3000, 1500)).toEqual({ width: 500, height: 1500 });
  });
});

describe("embedded images stay out of previews and search", () => {
  const md = "Intro ![shot](data:image/webp;base64,AAAA/BBBB==) outro";
  it("strips data-URL images", () => {
    expect(stripEmbeddedImages(md)).toBe("Intro shot  outro");
    expect(stripEmbeddedImages("![](https://x.com/a.png)")).toBe("![](https://x.com/a.png)");
  });
  it("excerpt never shows base64", () => {
    expect(excerpt(md)).not.toContain("base64");
    expect(excerpt(md)).toContain("Intro");
  });
});
