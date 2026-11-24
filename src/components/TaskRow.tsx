import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronRight, Plus, Trash2 } from "lucide-react";
import type { ID, Priority, Task } from "../data/types";
import { createTask, deleteTask, restoreTask, toggleTask, updateTask } from "../data/actions";
import { useAppData } from "../data/store";
import { PRIORITIES, labelOf } from "../data/meta";
import { isOverdue } from "../data/selectors";
import { cx, relativeDay, todayKey, addDays } from "../lib/utils";
import { AutoTextarea, Button, IconButton, Input, Select } from "./ui";
import { useFeedback } from "./feedback";

export function TaskRow({ task, showProject = true, defaultOpen = false }: { task: Task; showProject?: boolean; defaultOpen?: boolean }) {
  const data = useAppData();
  const [open, setOpen] = useState(defaultOpen);
  const { toast } = useFeedback();
  const project = task.projectId ? data.projects[task.projectId] : null;
  const overdue = isOverdue(task);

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
          {task.priority === "high" && !task.done && <span className="tone-danger small">High</span>}
          {task.due && <span className={cx("small", overdue ? "tone-warning" : "muted")}>{relativeDay(task.due)}</span>}
          {showProject && project && (
            <Link to={`/projects/${project.id}`} className="small muted link-quiet">
              {project.name || "Untitled project"}
            </Link>
          )}
        </div>
        <IconButton icon={open ? ChevronDown : ChevronRight} label={open ? "Hide details" : "Show details"} size="sm" onClick={() => setOpen((v) => !v)} />
      </div>
      {open && (
        <div className="task-details">
          <div className="grid-3">
            <label className="field">
              <span className="field-label">Due</span>
              <Input type="date" value={task.due} onChange={(e) => updateTask(task.id, { due: e.target.value })} />
            </label>
            <label className="field">
              <span className="field-label">Priority</span>
              <Select value={task.priority} onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}>
                {PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </label>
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

  const submit = () => {
    let text = title.trim();
    if (!text) return;
    let priority: Priority = "medium";
    let d = due;
    if (/(^|\s)!high\b/i.test(text)) priority = "high";
    if (/(^|\s)!low\b/i.test(text)) priority = "low";
    if (/(^|\s)today$/i.test(text)) d = todayKey();
    if (/(^|\s)tomorrow$/i.test(text)) d = addDays(todayKey(), 1);
    text = text.replace(/(^|\s)!(high|low|medium)\b/gi, " ").replace(/\s(today|tomorrow)$/i, "").trim();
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
