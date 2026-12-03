import { beforeEach, describe, expect, it } from "vitest";
import { getState, memoryAdapter, setStorageAdapter, flushSave } from "../data/store";
import {
  captureInbox,
  createIdea,
  createResearch,
  createTask,
  deleteIdea,
  deleteProject,
  linkResearch,
  promoteIdeaToProject,
  toggleTask,
  triageInbox,
  updateIdea,
  updateProject,
} from "../data/actions";
import { scoreTotal, filterTasks, projectProgress } from "../data/selectors";
import { createChecklist, toggleChecklistItem } from "../data/actions";
import { HANDBOOK_TEMPLATE_ID } from "../data/templates";
import { normaliseData } from "../data/factories";
import { addDays, todayKey } from "../lib/utils";

beforeEach(() => setStorageAdapter(memoryAdapter()));

describe("inbox", () => {
  it("detects a pasted URL as a link", () => {
    const item = captureInbox("https://example.com/article");
    expect(item.kind).toBe("link");
    expect(item.url).toBe("https://example.com/article");
  });

  it("triages into a research entry and removes the inbox item", () => {
    const item = captureInbox("Competitor X is slow on mobile\nTook 6s to load", "research", ["Speed Test"]);
    const route = triageInbox(item.id, "research");
    const s = getState();
    expect(s.inbox[item.id]).toBeUndefined();
    const r = Object.values(s.research)[0];
    expect(route).toBe(`/research/${r.id}`);
    expect(r.title).toBe("Competitor X is slow on mobile");
    expect(r.body).toBe("Took 6s to load");
    expect(r.tags).toEqual(["speed-test"]);
  });
});

describe("ideas and projects", () => {
  it("scores ideas out of 35", () => {
    const idea = createIdea({ title: "Ruler" });
    updateIdea(idea.id, { scores: { ...idea.scores, problemClarity: 4, actionIntent: 5 } });
    expect(scoreTotal(getState().ideas[idea.id])).toEqual({ total: 9, scored: 2, max: 35 });
  });

  it("promotes an idea to a project and carries research across", () => {
    const idea = createIdea({ title: "Image resizer" });
    const r = createResearch({ title: "Competitor", ideaIds: [idea.id] });
    const p = promoteIdeaToProject(idea.id)!;
    const s = getState();
    expect(s.ideas[idea.id].projectId).toBe(p.id);
    expect(s.ideas[idea.id].decision).toBe("build");
    expect(s.research[r.id].projectIds).toContain(p.id);
    // Promoting twice returns the same project.
    expect(promoteIdeaToProject(idea.id)!.id).toBe(p.id);
  });

  it("logs status changes and checklist progress", () => {
    const idea = createIdea({ title: "X" });
    const p = promoteIdeaToProject(idea.id)!;
    updateProject(p.id, { status: "building" });
    const c = createChecklist({ projectId: p.id, templateId: HANDBOOK_TEMPLATE_ID });
    toggleChecklistItem(c.id, c.items[0].id);
    const proj = getState().projects[p.id];
    expect(proj.activity[0].text).toMatch(/Checked/);
    expect(proj.activity[1].text).toMatch(/Checklist added/);
    expect(proj.activity[2].text).toMatch(/Building/);
    expect(projectProgress(getState(), p.id)).toEqual({ done: 1, total: 91 });
  });

  it("cleans up references on delete", () => {
    const idea = createIdea({ title: "A" });
    const p = promoteIdeaToProject(idea.id)!;
    const r = createResearch({ title: "R" });
    linkResearch(r.id, { ideaId: idea.id }, true);
    linkResearch(r.id, { projectId: p.id }, true);
    const t = createTask({ title: "T", projectId: p.id, ideaId: idea.id });
    deleteProject(p.id);
    let s = getState();
    expect(s.ideas[idea.id].projectId).toBeNull();
    expect(s.research[r.id].projectIds).toEqual([]);
    expect(s.tasks[t.id].projectId).toBeNull();
    deleteIdea(idea.id);
    s = getState();
    expect(s.research[r.id].ideaIds).toEqual([]);
    expect(s.tasks[t.id].ideaId).toBeNull();
  });
});

describe("tasks", () => {
  it("filters today (incl. overdue), upcoming, someday and done", () => {
    const overdue = createTask({ title: "old", due: addDays(todayKey(), -2) });
    const today = createTask({ title: "now", due: todayKey() });
    const later = createTask({ title: "later", due: addDays(todayKey(), 3) });
    const none = createTask({ title: "someday" });
    toggleTask(none.id);
    const all = Object.values(getState().tasks);
    expect(filterTasks(all, "today").map((t) => t.id)).toEqual([overdue.id, today.id]);
    expect(filterTasks(all, "upcoming").map((t) => t.id)).toEqual([later.id]);
    expect(filterTasks(all, "someday")).toHaveLength(0);
    expect(filterTasks(all, "done").map((t) => t.id)).toEqual([none.id]);
  });
});

describe("persistence", () => {
  it("saves through the adapter and round-trips via normaliseData", () => {
    const adapter = memoryAdapter();
    setStorageAdapter(adapter);
    createIdea({ title: "Persist me" });
    flushSave();
    const loaded = normaliseData(JSON.parse(JSON.stringify(adapter.load())));
    expect(Object.values(loaded.ideas)[0].title).toBe("Persist me");
  });

  it("fills defaults for partial imports and rejects junk", () => {
    const d = normaliseData({ ideas: { a: { title: "Old" } } });
    expect(d.ideas.a.status).toBe("raw");
    expect(d.ideas.a.scores.problemClarity).toBeNull();
    expect(() => normaliseData({ foo: 1 })).toThrow();
    expect(() => normaliseData("nope")).toThrow();
  });
});
