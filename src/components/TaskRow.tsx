import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, Flag, ListTree, Plus, Trash2, X } from "lucide-react";
import type { ID, Priority, Task } from "../data/types";
import { addSubtask, createTask, deleteTask, removeSubtask, renameSubtask, restoreTask, toggleSubtask, toggleTask, updateTask } from "../data/actions";
import { useAppData } from "../data/store";
import { PRIORITIES, labelOf } from "../data/meta";
import { isOverdue } from "../data/selectors";
import { cx, relativeDay, todayKey, addDays } from "../lib/utils";
import { AutoTextarea, Button, IconButton, Input, Segmented, Select } from "./ui";
import { ProjectIcon } from "./Appearance";
import { useFeedback } from "./feedback";

export function TaskRow({ task, showProject = true, defaultOpen = false }: { task: Task; showProject?: boolean; defaultOpen?: boolean }) {
  const data = useAppData();
  const [open, setOpen] = useState(defaultOpen);
  const { toast } = useFeedback();
  const project = task.projectId ? data.projects[task.projectId] : null;
  const overdue = isOverdue(task);
  const [subDraft, setSubDraft] = useState("");
  const subDone = task.subtasks.filter((x) => x.done).length;
  // Days until next Monday (1–7).
  const nextMonday = addDays(todayKey(), (8 - new Date().getDay()) % 7 || 7);
  const dueChoices: { label: string; value: string }[] = [
    { label: "Today", value: todayKey() },
    { label: "Tomorrow", value: addDays(todayKey(), 1) },
    { label: "Next week", value: nextMonday },
  ];

  const remove = () => {
    deleteTask(task.id);
    toast("Task deleted", { label: "Undo", run: () => restoreTask(task) });
  };

  return (
    <li className={cx("task", task.done && "task-done", open && "task-open")} id={`task-${task.id}`}>
      <div className="task-line">
        <input type="checkbox" className="checkbox" checked={task.done} onChange={() => toggleTask(task.id)} aria-label={task.done ? "Mark as not done" : "Mark as done"} />
        <input
          className="task-title"
          value={task.title}
          placeholder="Untitled task"
          aria-label="Task title"
          onChange={(e) => updateTask(task.id, { title: e.target.value })}
        />
        <div className="task-meta">
          {task.subtasks.length > 0 && (
            <button type="button" className={cx("task-pill", subDone === task.subtasks.length && "tone-success")} onClick={() => setOpen(true)} title="Subtasks">
              <ListTree size={12} strokeWidth={1.75} aria-hidden />
              {subDone}/{task.subtasks.length}
            </button>
          )}
          {task.priority === "high" && !task.done && (
            <span className="tone-danger small inline-icon">
              <Flag size={12} strokeWidth={2} aria-hidden /> High
            </span>
          )}
          {task.due && <span className={cx("small", overdue ? "tone-warning" : "muted")}>{relativeDay(task.due)}</span>}
          {showProject && project && (
            <Link to={`/projects/${project.id}`} className="small muted link-quiet inline-icon">
              <ProjectIcon project={project} size="sm" />
              {project.name || "Untitled project"}
            </Link>
          )}
        </div>
        <IconButton icon={open ? ChevronDown : ChevronRight} label={open ? "Hide details" : "Show details"} size="sm" onClick={() => setOpen((v) => !v)} />
      </div>
      {open && (
        <div className="task-details">
          <div className="task-detail-grid">
            <div className="field">
              <span className="field-label">Due</span>
              <div className="due-row">
                <Input type="date" value={task.due} onChange={(e) => updateTask(task.id, { due: e.target.value })} aria-label="Due date" />
                <div className="chips">
                  {dueChoices.map((c) => (
                    <button key={c.label} type="button" className={cx("chip", task.due === c.value && "chip-selected")} onClick={() => updateTask(task.id, { due: c.value })}>
                      {c.label}
                    </button>
                  ))}
                  {task.due && (
                    <button type="button" className="chip" onClick={() => updateTask(task.id, { due: "" })}>
                      No date
                    </button>
                  )}
                </div>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Priority</span>
              <Segmented<Priority> label="Priority" value={task.priority} onChange={(priority) => updateTask(task.id, { priority })} options={PRIORITIES.map((p) => ({ value: p.value, label: p.label }))} />
            </div>
            <label className="field">
              <span className="field-label">Project</span>
              <Select value={task.projectId ?? ""} onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}>
                <option value="">None</option>
                {Object.values(data.projects).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name || "Untitled project"}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <div className="field">
            <span className="field-label">
              Subtasks {task.subtasks.length > 0 && `· ${subDone}/${task.subtasks.length}`}
            </span>
            {task.subtasks.length > 0 && (
              <ul className="subtasks">
                {task.subtasks.map((st) => (
                  <li key={st.id} className={cx("subtask", st.done && "subtask-done")}>
                    <input type="checkbox" className="checkbox" checked={st.done} onChange={() => toggleSubtask(task.id, st.id)} aria-label={st.done ? "Mark subtask as not done" : "Mark subtask as done"} />
                    <input className="subtask-text" value={st.text} onChange={(e) => renameSubtask(task.id, st.id, e.target.value)} aria-label="Subtask" />
                    <IconButton icon={X} label="Remove subtask" size="sm" onClick={() => removeSubtask(task.id, st.id)} />
                  </li>
                ))}
              </ul>
            )}
            <form
              className="subtask-add"
              onSubmit={(e) => {
                e.preventDefault();
                if (!subDraft.trim()) return;
                addSubtask(task.id, subDraft);
                setSubDraft("");
              }}
            >
              <Plus size={14} strokeWidth={1.75} aria-hidden className="muted" />
              <input className="subtask-text" value={subDraft} onChange={(e) => setSubDraft(e.target.value)} placeholder="Add a subtask and press Enter" aria-label="New subtask" />
            </form>
          </div>
          <label className="field">
            <span className="field-label">Notes</span>
            <AutoTextarea value={task.notes} onChange={(e) => updateTask(task.id, { notes: e.target.value })} placeholder="Details, links, acceptance criteria…" />
          </label>
          <div className="row-actions">
            <span className="muted small grow">
              {labelOf(PRIORITIES, task.priority)} priority{task.ideaId && data.ideas[task.ideaId] ? ` · from idea “${data.ideas[task.ideaId].title}”` : ""}
            </span>
            <Button size="sm" variant="ghost" icon={Trash2} onClick={remove}>
              Delete
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}

/** One-line task creator. Supports "!high" and "today"/"tomorrow" shortcuts in the text. */
export function QuickAddTask({ projectId = null, ideaId = null, defaultDue = "" }: { projectId?: ID | null; ideaId?: ID | null; defaultDue?: string }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(defaultDue);
  // Follow the view's default date (e.g. switching Tasks from Today to Upcoming).
  useEffect(() => setDue(defaultDue), [defaultDue]);

  const submit = () => {
    let text = title.trim();
    if (!text) return;
    let priority: Priority = "medium";
    let d = due;
    if (/(^|\s)!high\b/i.test(text)) priority = "high";
    if (/(^|\s)!low\b/i.test(text)) priority = "low";
    if (/(^|\s)today$/i.test(text)) d = todayKey();
    if (/(^|\s)tomorrow$/i.test(text)) d = addDays(todayKey(), 1);
    const cleaned = text.replace(/(^|\s)!(high|low|medium)\b/gi, " ").replace(/\s(today|tomorrow)$/i, "").trim();
    text = cleaned || text;
    createTask({ title: text, priority, due: d, projectId, ideaId });
    setTitle("");
  };

  return (
    <form
      className="quick-add"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Plus size={16} strokeWidth={1.75} aria-hidden className="muted" />
      <input
        className="quick-add-input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Add a task…"
        title="Tip: add “!high” for priority, or end with “today” / “tomorrow”"
        aria-label="New task"
      />
      <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className="quick-add-date" />
      <Button type="submit" size="sm" disabled={!title.trim()}>
        Add
      </Button>
    </form>
  );
}
