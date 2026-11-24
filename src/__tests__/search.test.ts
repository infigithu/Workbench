import { beforeEach, describe, expect, it } from "vitest";
import { getState, memoryAdapter, setStorageAdapter } from "../data/store";
import { createIdea, createResearch, createTask } from "../data/actions";
import { parseQuery, search } from "../lib/search";
import { toggleTaskInMarkdown } from "../lib/markdown";

beforeEach(() => setStorageAdapter(memoryAdapter()));

describe("search", () => {
  it("parses tags and types", () => {
    expect(parseQuery("ruler #seo type:idea")).toEqual({ terms: ["ruler"], tags: ["seo"], types: ["idea"] });
  });

  it("finds records by body text, worksheet and competitor fields", () => {
    const idea = createIdea({ title: "Screen ruler" });
    idea.competitors = [];
    createResearch({ title: "Calibration notes", body: "Use a credit card to calibrate" });
    createTask({ title: "Write privacy page" });
    const s = getState();
    expect(search(s, "credit card")[0].title).toBe("Calibration notes");
    expect(search(s, "ruler")[0].type).toBe("idea");
    expect(search(s, "privacy type:task")).toHaveLength(1);
  });

  it("includes the handbook", () => {
    const res = search(getState(), "ads.txt");
    expect(res.some((r) => r.type === "handbook")).toBe(true);
  });

  it("filters by tag", () => {
    createResearch({ title: "A", tags: ["seo"] });
    createResearch({ title: "B", tags: ["design"] });
    const res = search(getState(), "#seo");
    expect(res.map((r) => r.title)).toEqual(["A"]);
  });
});

describe("markdown tasks", () => {
  it("toggles the n-th checkbox only", () => {
    const md = "- [ ] one\n- [x] two\n  - [ ] three";
    expect(toggleTaskInMarkdown(md, 0)).toBe("- [x] one\n- [x] two\n  - [ ] three");
    expect(toggleTaskInMarkdown(md, 1)).toBe("- [ ] one\n- [ ] two\n  - [ ] three");
    expect(toggleTaskInMarkdown(md, 2)).toBe("- [ ] one\n- [x] two\n  - [x] three");
  });
});
