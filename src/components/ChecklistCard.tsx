// A fully editable checklist: tick, rename, add, delete, drag to reorder (or Alt+↑/↓),
// grouped by section. Used for project checklists and global checklists alike.
import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, ChevronDown, ChevronRight, Copy, Eye, EyeOff, GripVertical, MoreHorizontal, RotateCcw, Trash2, X } from "lucide-react";
import type { Checklist } from "../data/types";
import {
  addChecklistItem,
  deleteChecklist,
  moveChecklistItem,
  removeChecklistItem,
  resetChecklist,
  restoreChecklist,
  saveChecklistAsTemplate,
  toggleChecklistItem,
  updateChecklist,
  updateChecklistItem,
} from "../data/actions";
import { checklistStats } from "../data/selectors";
import { HANDBOOK_TEMPLATE_ID, handbookChapterFor } from "../data/templates";
import { cx } from "../lib/utils";
import { IconButton, Menu, ProgressBar } from "./ui";
import { useFeedback } from "./feedback";

interface Group {
  section: string;
  items: { item: Checklist["items"][number]; index: number }[];
}

function groupItems(c: Checklist): Group[] {
  const groups: Group[] = [];
  c.items.forEach((item, index) => {
    const last = groups[groups.length - 1];
    if (last && last.section === item.section) last.items.push({ item, index });
    else groups.push({ section: item.section, items: [{ item, index }] });
  });
  return groups;
}

export function ChecklistCard({ checklist, defaultOpen = true }: { checklist: Checklist; defaultOpen?: boolean }) {
  const { confirm, toast } = useFeedback();
  const [open, setOpen] = useState(defaultOpen);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [hideDone, setHideDone] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [draftSection, setDraftSection] = useState("");
  const stats = checklistStats(checklist);
  const groups = groupItems(checklist);
  const sections = Array.from(new Set(checklist.items.map((i) => i.section).filter(Boolean)));
  const isHandbook = checklist.templateId === HANDBOOK_TEMPLATE_ID;
  const complete = stats.total > 0 && stats.done === stats.total;

  const remove = async () => {
    const ok = await confirm({ title: `Delete “${checklist.title || "Checklist"}”?`, message: `${stats.total} item${stats.total === 1 ? "" : "s"} will be removed.`, confirmLabel: "Delete checklist", danger: true });
    if (!ok) return;
    const copy = checklist;
    deleteChecklist(checklist.id);
    toast("Checklist deleted", { label: "Undo", run: () => restoreChecklist(copy) });
  };

  const drop = (targetIndex: number) => {
    if (!dragId) return;
    const from = checklist.items.findIndex((i) => i.id === dragId);
    moveChecklistItem(checklist.id, dragId, from < targetIndex ? targetIndex - 1 : targetIndex);
    setDragId(null);
    setOverIndex(null);
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addChecklistItem(checklist.id, draft, draftSection.trim());
    setDraft("");
  };

  return (
    <article className={cx("card checklist-card", complete && "checklist-complete")} id={checklist.id}>
      <header className="checklist-card-head">
        <IconButton icon={open ? ChevronDown : ChevronRight} label={open ? "Collapse" : "Expand"} size="sm" onClick={() => setOpen((v) => !v)} />
        <input className="checklist-name" value={checklist.title} placeholder="Checklist name" aria-label="Checklist name" onChange={(e) => updateChecklist(checklist.id, { title: e.target.value })} />
        <span className="checklist-progress">
          <ProgressBar value={stats.done} max={stats.total} label={`${checklist.title} progress`} />
          <span className="small tabular">
            {stats.done}/{stats.total}
          </span>
        </span>
        <Menu
          label="Checklist options"
          icon={MoreHorizontal}
          items={[
            { label: hideDone ? "Show completed" : "Hide completed", icon: hideDone ? Eye : EyeOff, onSelect: () => setHideDone((v) => !v) },
            {
              label: "Save as template",
              icon: Copy,
              onSelect: () => {
                saveChecklistAsTemplate(checklist.id);
                toast("Saved as a template");
              },
            },
            stats.done
              ? {
                  label: "Uncheck all",
                  icon: RotateCcw,
                  onSelect: async () => {
                    if (await confirm({ title: "Uncheck every item?", confirmLabel: "Uncheck all" })) resetChecklist(checklist.id);
                  },
                }
              : null,
            { label: "Delete checklist", icon: Trash2, danger: true, onSelect: remove },
          ]}
        />
      </header>

      {open && (
        <div className="checklist-body">
          {!checklist.items.length && <p className="muted small pad-y">No items yet. Add the first step below.</p>}
          {groups.map((g, gi) => {
            const done = g.items.filter((x) => x.item.done).length;
            const isClosed = closed[g.section + gi];
            const chapter = isHandbook ? handbookChapterFor(g.section) : "";
            const visible = hideDone ? g.items.filter((x) => !x.item.done) : g.items;
            return (
              <section key={g.section + gi} className="cl-group">
                {g.section && (
                  <button type="button" className="cl-group-head" aria-expanded={!isClosed} onClick={() => setClosed((c) => ({ ...c, [g.section + gi]: !isClosed }))}>
                    {isClosed ? <ChevronRight size={14} strokeWidth={1.75} aria-hidden /> : <ChevronDown size={14} strokeWidth={1.75} aria-hidden />}
                    <span className="cl-group-title">{g.section}</span>
                    <span className={cx("small tabular", done === g.items.length ? "tone-success" : "muted")}>
                      {done}/{g.items.length}
                    </span>
                  </button>
                )}
                {!isClosed && (
                  <ul className="cl-items">
                    {visible.map(({ item, index }) => (
                      <li
                        key={item.id}
                        className={cx("cl-item", item.done && "cl-done", dragId === item.id && "cl-dragging", overIndex === index && dragId !== item.id && "cl-over")}
                        draggable
                        onDragStart={(e) => {
                          setDragId(item.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", item.text);
                        }}
                        onDragEnd={() => {
                          setDragId(null);
                          setOverIndex(null);
                        }}
                        onDragOver={(e) => {
                          if (!dragId) return;
                          e.preventDefault();
                          setOverIndex(index);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          drop(index);
                        }}
                      >
                        <span className="cl-handle" aria-hidden title="Drag to reorder">
                          <GripVertical size={14} strokeWidth={1.75} />
                        </span>
                        <input type="checkbox" className="checkbox" checked={item.done} onChange={() => toggleChecklistItem(checklist.id, item.id)} aria-label={item.done ? "Mark as not done" : "Mark as done"} />
                        <input
                          className="cl-text"
                          value={item.text}
                          aria-label="Item"
                          title="Alt + ↑/↓ to move"
                          onChange={(e) => updateChecklistItem(checklist.id, item.id, { text: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                              e.preventDefault();
                              moveChecklistItem(checklist.id, item.id, index + (e.key === "ArrowUp" ? -1 : 1));
                              const target = e.currentTarget;
                              requestAnimationFrame(() => target.focus());
                            } else if (e.key === "Backspace" && !item.text) {
                              e.preventDefault();
                              removeChecklistItem(checklist.id, item.id);
                            }
                          }}
                        />
                        <IconButton icon={X} label="Remove item" size="sm" className="cl-remove" onClick={() => removeChecklistItem(checklist.id, item.id)} />
                      </li>
                    ))}
                    {/* Drop zone at the end of the group so items can land last in a section. */}
                    {dragId && (
                      <li
                        className={cx("cl-dropzone", overIndex === g.items[g.items.length - 1].index + 1 && "cl-over")}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setOverIndex(g.items[g.items.length - 1].index + 1);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          drop(g.items[g.items.length - 1].index + 1);
                        }}
                      />
                    )}
                  </ul>
                )}
                {!isClosed && chapter && (
                  <Link to={`/knowledge/${chapter}`} className="link-quiet small inline-icon cl-ref">
                    <BookOpen size={12} strokeWidth={1.75} aria-hidden /> Read the guidance
                  </Link>
                )}
              </section>
            );
          })}
          <form className="cl-add" onSubmit={add}>
            <input className="cl-add-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add an item…" aria-label="New item" />
            <input
              className="cl-add-section"
              value={draftSection}
              onChange={(e) => setDraftSection(e.target.value)}
              placeholder="Section (optional)"
              aria-label="Section"
              list={`sections-${checklist.id}`}
            />
            <datalist id={`sections-${checklist.id}`}>
              {sections.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <button type="submit" className="btn btn-default btn-sm" disabled={!draft.trim()}>
              Add
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
