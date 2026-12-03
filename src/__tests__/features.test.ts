import { beforeEach, describe, expect, it } from "vitest";
import { getState, memoryAdapter, setStorageAdapter } from "../data/store";
import {
  addChecklistItem,
  addSubtask,
  connect,
  createBoard,
  createChecklist,
  createIdea,
  createPin,
  createProject,
  createResearch,
  createTask,
  createTemplate,
  deleteBoard,
  deleteIdea,
  deleteProject,
  deleteTag,
  moveChecklistItem,
  movePin,
  renameTag,
  saveChecklistAsTemplate,
  setNodePositions,
  setTagMeta,
  toggleSubtask,
  updateIdea,
} from "../data/actions";
import { buildGraph, checklistsFor, projectMilestones, projectProgress, tagCounts } from "../data/selectors";
import { normaliseData, SCHEMA_VERSION } from "../data/factories";
import { HANDBOOK_TEMPLATE_ID } from "../data/templates";

beforeEach(() => setStorageAdapter(memoryAdapter()));

describe("migration v1 → v2", () => {
  it("turns the handbook checklist map into a checklist record and keeps progress", () => {
    const d = normaliseData({
      version: 1,
      projects: { p1: { id: "p1", name: "Old", checklist: { "A-1": true, "B-2": true, "C-1": false } } },
      tasks: { t1: { id: "t1", title: "x" } },
    });
    expect(d.version).toBe(SCHEMA_VERSION);
    const lists = checklistsFor(d, "p1");
    expect(lists).toHaveLength(1);
    expect(lists[0].templateId).toBe(HANDBOOK_TEMPLATE_ID);
    expect(lists[0].items.filter((i) => i.done)).toHaveLength(2);
    expect(lists[0].items[0].section).toMatch(/^A\. /);
    expect(d.projects.p1.icon).toBe("");
    expect(d.tasks.t1.subtasks).toEqual([]);
    // Normalising already-migrated data again must not duplicate the checklist.
    expect(checklistsFor(normaliseData(JSON.parse(JSON.stringify(d))), "p1")).toHaveLength(1);
  });

  it("drops invalid colours and broken connections", () => {
    const d = normaliseData({
      projects: { p: { id: "p", color: "neon" } },
      connections: { c: { id: "c", from: { collection: "projects", id: "p" } } },
    });
    expect(d.projects.p.color).toBe("");
    expect(d.connections).toEqual({});
  });
});

describe("checklists and templates", () => {
  it("creates from a template, adds, reorders and saves back as a template", () => {
    const p = createProject({ name: "Tool" });
    const c = createChecklist({ projectId: p.id, templateId: "builtin:mvp" });
    expect(c.items.length).toBeGreaterThan(5);
    addChecklistItem(c.id, "Custom step", "Ship");
    let items = getState().checklists[c.id].items;
    const custom = items[items.length - 1];
    moveChecklistItem(c.id, custom.id, 0);
    items = getState().checklists[c.id].items;
    expect(items[0].text).toBe("Custom step");
    expect(items[0].section).toBe("Build"); // joined the section it was dropped into
    const t = saveChecklistAsTemplate(c.id)!;
    expect(t.items[0].text).toBe("Custom step");
    const again = createChecklist({ templateId: t.id });
    expect(again.projectId).toBeNull();
    expect(again.items.every((i) => !i.done)).toBe(true);
  });

  it("deleting a project removes its checklists and keeps its boards as global", () => {
    const p = createProject({ name: "P" });
    const c = createChecklist({ projectId: p.id });
    const b = createBoard({ projectId: p.id, title: "Moodboard" });
    deleteProject(p.id);
    const s = getState();
    expect(s.checklists[c.id]).toBeUndefined();
    expect(s.boards[b.id].projectId).toBeNull();
  });

  it("builds milestones per section and counts tasks in progress", () => {
    const p = createProject({ name: "P" });
    createChecklist({ projectId: p.id, templateId: "builtin:validate" });
    createTask({ title: "t", projectId: p.id });
    const ms = projectMilestones(getState(), p.id);
    expect(ms.map((m) => m.label)).toEqual(["Problem", "Market", "Decision", "Tasks"]);
    expect(projectProgress(getState(), p.id).total).toBe(9);
  });

  it("user templates are separate from built-ins", () => {
    const t = createTemplate({ kind: "journal", title: "Mine", body: "## Hi" });
    expect(getState().templates[t.id].kind).toBe("journal");
  });
});

describe("inspiration", () => {
  it("moves a pin between boards and deletes pins with their board", () => {
    const a = createBoard({ title: "A" });
    const b = createBoard({ title: "B" });
    const pin = createPin({ boardId: a.id, kind: "image", url: "https://example.com/x.png" });
    movePin(pin.id, b.id);
    expect(getState().pins[pin.id].boardId).toBe(b.id);
    movePin(pin.id, "missing");
    expect(getState().pins[pin.id].boardId).toBe(b.id);
    deleteBoard(b.id);
    expect(getState().pins[pin.id]).toBeUndefined();
  });
});

describe("universe", () => {
  it("combines relations and manual links, and cleans up on delete", () => {
    const p = createProject({ name: "P", color: "green" });
    const q = createProject({ name: "Q" });
    const i = createIdea({ title: "I" });
    updateIdea(i.id, { projectId: p.id });
    const r = createResearch({ title: "R", ideaIds: [i.id] });
    const c = connect({ collection: "projects", id: p.id }, { collection: "projects", id: q.id }, { label: "shares code", color: "red" })!;
    // Connecting the same pair again returns the existing link.
    expect(connect({ collection: "projects", id: q.id }, { collection: "projects", id: p.id })!.id).toBe(c.id);
    setNodePositions({ [`ideas:${i.id}`]: { x: 1, y: 2 } });

    const g = buildGraph(getState());
    expect(g.nodes).toHaveLength(4);
    expect(g.edges.filter((e) => e.kind === "manual")).toHaveLength(1);
    expect(g.edges.filter((e) => e.kind === "relation")).toHaveLength(2);
    expect(g.nodes.find((n) => n.ref.id === p.id)!.color).toBe("green");

    deleteIdea(i.id);
    expect(getState().universe[`ideas:${i.id}`]).toBeUndefined();
    deleteProject(q.id);
    expect(getState().connections[c.id]).toBeUndefined();
    expect(buildGraph(getState()).nodes.map((n) => n.ref.id).sort()).toEqual([p.id, r.id].sort());
  });
});

describe("tags", () => {
  it("renames (merging) and deletes tags everywhere", () => {
    createIdea({ title: "a", tags: ["ui", "web"] });
    createTask({ title: "b", tags: ["ui"] });
    setTagMeta("ui", { color: "blue", hidden: true });
    renameTag("ui", "Design");
    let counts = tagCounts(getState());
    expect(counts.find((t) => t.tag === "design")?.count).toBe(2);
    expect(getState().tagMeta.design).toEqual({ color: "blue", hidden: true });
    renameTag("web", "design"); // merge
    expect(Object.values(getState().ideas)[0].tags).toEqual(["design"]);
    deleteTag("design");
    counts = tagCounts(getState());
    expect(counts).toEqual([]);
    expect(getState().tagMeta.design).toBeUndefined();
  });
});

describe("subtasks", () => {
  it("adds and toggles subtasks", () => {
    const t = createTask({ title: "Ship" });
    addSubtask(t.id, "Write copy");
    const st = getState().tasks[t.id].subtasks[0];
    toggleSubtask(t.id, st.id);
    expect(getState().tasks[t.id].subtasks[0].done).toBe(true);
  });
});

describe("template text format", () => {
  it("round-trips sections and items", async () => {
    const { itemsToText, textToItems } = await import("../data/templates");
    const items = textToItems("## Build\n- [ ] Core flow\nTests\n\n## Ship\n* Deploy");
    expect(items).toEqual([
      { text: "Core flow", section: "Build" },
      { text: "Tests", section: "Build" },
      { text: "Deploy", section: "Ship" },
    ]);
    expect(textToItems(itemsToText(items))).toEqual(items);
  });
});

describe("force layout", () => {
  it("is deterministic, keeps fixed nodes and pulls linked nodes closer than unlinked ones", async () => {
    const { forceLayout } = await import("../lib/forceLayout");
    const nodes = ["a", "b", "c", "d"].map((key) => ({ key, weight: 1 }));
    const edges = [{ from: "a", to: "b" }];
    const one = forceLayout(nodes, edges, { d: { x: 500, y: 500 } });
    const two = forceLayout(nodes, edges, { d: { x: 500, y: 500 } });
    expect(one).toEqual(two);
    expect(one.d).toEqual({ x: 500, y: 500 });
    const dist = (p: string, q: string) => Math.hypot(one[p].x - one[q].x, one[p].y - one[q].y);
    expect(dist("a", "b")).toBeLessThan(dist("a", "c"));
  });
});

describe("activityPerDay", () => {
  it("counts records created today and tasks completed today, oldest day first", async () => {
    const { activityPerDay } = await import("../data/selectors");
    const { captureInbox, toggleTask } = await import("../data/actions");
    createIdea({ title: "A" });
    captureInbox("thought");
    const t = createTask({ title: "Do it" });
    toggleTask(t.id);
    const days = activityPerDay(getState(), 7);
    expect(days).toHaveLength(7);
    const today = days[days.length - 1];
    expect(today.created).toBe(3);
    expect(today.completed).toBe(1);
    expect(days.slice(0, -1).every((d) => d.created === 0 && d.completed === 0)).toBe(true);
  });
});
