import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Plus, Search, type LucideIcon } from "lucide-react";
import { Modal } from "./Modal";
import { useAppData } from "../data/store";
import { createBoard, createChecklist, createIdea, createProject, createResearch, createTask } from "../data/actions";
import { describe } from "../data/selectors";
import { RESULT_LABEL, search } from "../lib/search";
import { cx, todayKey } from "../lib/utils";
import { NAV } from "./nav";

interface Item {
  id: string;
  group: string;
  label: string;
  meta?: string;
  icon?: LucideIcon;
  run: () => void;
}

export function CommandPalette({ open, initialQuery, onClose }: { open: boolean; initialQuery: string; onClose: () => void }) {
  const data = useAppData();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (open) {
      setQ(initialQuery);
      setActive(0);
    }
  }, [open, initialQuery]);

  const go = (route: string) => {
    onClose();
    navigate(route);
  };

  const items = useMemo<Item[]>(() => {
    const query = q.trim();
    const actions: Item[] = [
      { id: "new-idea", group: "Create", label: "New idea", icon: Plus, run: () => go(`/ideas/${createIdea().id}`) },
      { id: "new-research", group: "Create", label: "New research entry", icon: Plus, run: () => go(`/research/${createResearch().id}`) },
      { id: "new-note", group: "Create", label: "New note", icon: Plus, run: () => go(`/research/${createResearch({ kind: "note" }).id}`) },
      { id: "new-project", group: "Create", label: "New project", icon: Plus, run: () => go(`/projects/${createProject().id}`) },
      {
        id: "new-task",
        group: "Create",
        label: query ? `New task: ${query}` : "New task",
        icon: Plus,
        run: () => {
          if (query) createTask({ title: query, due: todayKey() });
          go("/tasks");
        },
      },
      { id: "new-board", group: "Create", label: "New inspiration board", icon: Plus, run: () => go(`/inspiration/${createBoard({ title: "New board" }).id}`) },
      { id: "new-checklist", group: "Create", label: "New global checklist", icon: Plus, run: () => go(`/checklists#${createChecklist({ title: "Checklist" }).id}`) },
      { id: "journal", group: "Create", label: "Write today's journal", icon: Plus, run: () => go(`/journal/${todayKey()}`) },
    ];
    const nav: Item[] = [...NAV, { to: "/settings", label: "Settings" }].map((n) => ({
      id: `nav-${n.to}`,
      group: "Go to",
      label: n.label,
      icon: ArrowRight,
      run: () => go(n.to),
    }));

    if (!query) {
      const recent: Item[] = data.recent
        .map((r): Item | null => {
          const info = describe(data, r.collection, r.id);
          return info ? { id: `recent-${r.collection}-${r.id}`, group: "Recent", label: info.title, meta: info.meta, run: () => go(info.route) } : null;
        })
        .filter((x): x is Item => !!x)
        .slice(0, 6);
      return [...recent, ...actions, ...nav];
    }

    const lower = query.toLowerCase();
    const results: Item[] = search(data, query, 30).map((r) => ({
      id: `res-${r.type}-${r.id}`,
      group: "Results",
      label: r.title,
      meta: RESULT_LABEL[r.type],
      icon: Search,
      run: () => go(r.route),
    }));
    const matchedActions = [...actions, ...nav].filter((a) => a.label.toLowerCase().includes(lower) || a.id === "new-task");
    const all: Item[] = [
      ...results,
      ...matchedActions,
      { id: "search-all", group: "Search", label: `See all results for “${query}”`, icon: Search, run: () => go(`/search?q=${encodeURIComponent(query)}`) },
    ];
    return all;
    // go is stable enough for this memo; recomputed whenever data or query changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, data]);

  useEffect(() => setActive(0), [q]);

  const groups: { name: string; items: (Item & { index: number })[] }[] = [];
  items.forEach((it, index) => {
    const g = groups.find((x) => x.name === it.group);
    if (g) g.items.push({ ...it, index });
    else groups.push({ name: it.group, items: [{ ...it, index }] });
  });

  return (
    <Modal open={open} onClose={onClose} bare title="Command palette" className="palette">
      <div className="palette-input-wrap">
        <Search size={16} strokeWidth={1.75} aria-hidden />
        <input
          className="palette-input"
          value={q}
          autoFocus
          data-autofocus
          placeholder="Search everything, or type a command…  (#tag, type:idea)"
          aria-label="Search"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(items.length - 1, a + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(0, a - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              items[active]?.run();
            }
          }}
        />
      </div>
      <div className="palette-results" role="listbox" aria-label="Results">
        {groups.map((g) => (
          <div key={g.name} className="palette-group">
            <div className="palette-group-name">{g.name}</div>
            {g.items.map((it) => (
              <button
                key={it.id}
                type="button"
                role="option"
                aria-selected={it.index === active}
                className={cx("palette-item", it.index === active && "palette-active")}
                onMouseMove={() => setActive(it.index)}
                onClick={() => it.run()}
                ref={(el) => {
                  if (el && it.index === active) el.scrollIntoView({ block: "nearest" });
                }}
              >
                {it.icon && <it.icon size={14} strokeWidth={1.75} aria-hidden />}
                <span className="row-title">{it.label}</span>
                {it.meta && <span className="row-meta">{it.meta}</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  );
}
