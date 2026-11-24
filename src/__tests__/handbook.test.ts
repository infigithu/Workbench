import { describe, expect, it } from "vitest";
import { CHECKLIST, HANDBOOK, resolveRef } from "../content/handbook";

describe("handbook parser", () => {
  it("finds all 10 modules in order", () => {
    const modules = HANDBOOK.filter((c) => c.module !== null).map((c) => c.module);
    expect(modules).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("keeps intro, how-to, checklist and principles chapters", () => {
    const titles = HANDBOOK.map((c) => c.title);
    expect(titles[0]).toBe("Introduction");
    expect(titles).toContain("How to use this handbook");
    expect(titles.some((t) => /Master micro-tool execution checklist/.test(t))).toBe(true);
    expect(titles.some((t) => /Final operating principles/.test(t))).toBe(true);
    expect(HANDBOOK).toHaveLength(14);
  });

  it("converts Pandoc tables to pipe tables", () => {
    const m1 = HANDBOOK.find((c) => c.slug === "module-1")!;
    const audit = m1.sections.find((s) => s.heading.startsWith("1.4"))!;
    expect(audit.markdown).toContain("| Dimension | Questions to investigate |\n| --- | --- |");
    expect(audit.markdown).toContain("| Functionality | Does the tool solve the task completely? |");
    const score = m1.sections.find((s) => s.heading.startsWith("1.7"))!;
    expect(score.markdown).toContain("| Action intent | Mostly passive reading | Visitor wants an immediate result |");
    const m7 = HANDBOOK.find((c) => c.slug === "module-7")!;
    const cwv = m7.sections.find((s) => s.heading.startsWith("7.6"))!;
    expect(cwv.markdown).toContain("| Largest Contentful Paint (LCP) | 2.5 seconds or less |");
  });

  it("does not alter code blocks", () => {
    const m3 = HANDBOOK.find((c) => c.slug === "module-3")!;
    const env = m3.sections.find((s) => s.heading.startsWith("3.6"))!;
    expect(env.markdown).toContain("# Install dependencies");
    expect(env.markdown).toContain("npm run build");
  });

  it("normalises em dashes and ranges in prose", () => {
    const m1 = HANDBOOK.find((c) => c.slug === "module-1")!;
    expect(m1.title).toBe("Module 1 — Opportunity discovery and idea validation");
    expect(m1.sections.find((s) => s.heading.startsWith("1.5"))!.markdown).toContain("100–1,000");
  });

  it("parses the master checklist A–J with every item", () => {
    expect(CHECKLIST.map((s) => s.letter).join("")).toBe("ABCDEFGHIJ");
    expect(CHECKLIST.map((s) => s.items.length)).toEqual([9, 8, 8, 11, 9, 11, 8, 8, 11, 8]);
    expect(CHECKLIST[1].items[7].label).toBe("International pages are based on genuine language and market research.");
    expect(CHECKLIST[0].chapter).toBe("module-1");
  });

  it("resolves section refs", () => {
    const r = resolveRef("module-1#17-evaluate-the-opportunity");
    expect(r?.section?.heading).toBe("1.7 Evaluate the opportunity");
  });
});
