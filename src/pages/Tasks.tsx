import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppData } from "../data/store";
import { filterTasks, type TaskView } from "../data/selectors";
import { EmptyState, PageHeader, Select, Tabs } from "../components/ui";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { relativeDay, todayKey } from "../lib/utils";

export function TasksPage() {
  const data = useAppData();
  const [params] = useSearchParams();
  const openId = params.get("open");
  const [view, setView] = useState<TaskView>("today");
  const [project, setProject] = useState("");

  const tasks = useMemo(() => Object.values(data.tasks).filter((t) => !project || t.projectId === project), [data.tasks, project]);
  const counts = useMemo(
    () => ({
      today: filterTasks(tasks, "today").length,
      upcoming: filterTasks(tasks, "upcoming").length,
      someday: filterTasks(tasks, "someday").length,
    }),
    [tasks],
  );

  // Opening a task from search: switch to "All" so it is visible, then scroll to it.
  useEffect(() => {
    if (!openId) return;
    setView("all");
    const t = setTimeout(() => document.getElementById(`task-${openId}`)?.scrollIntoView({ block: "center" }), 50);
    return () => clearTimeout(t);
  }, [openId]);

  const list = filterTasks(tasks, view);
  const projects = Object.values(data.projects);
  const today = todayKey();
  const overdue = list.filter((t) => view === "today" && t.due < today);
  const dueToday = view === "today" ? list.filter((t) => t.due >= today) : [];
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const open = tasks.filter((t) => !t.done).length;
  const doneWeek = tasks.filter((t) => t.done && t.doneAt >= weekAgo).length;

  const group = (title: string, items: typeof list, tone?: string) => (
    <section key={title} className="task-day">
      <h2 className="task-day-title">
        <span className={tone}>{title}</span>
        <span className="task-day-count">{items.length}</span>
      </h2>
      <ul className="rows tasks">
        {items.map((t) => (
          <TaskRow key={t.id} task={t} defaultOpen={t.id === openId} />
        ))}
      </ul>
    </section>
  );

  return (
    <div className="page">
      <PageHeader
        title="Tasks"
        subtitle={tasks.length ? `${open} open · ${doneWeek} done in the last 7 days. Open a task for subtasks, dates and notes.` : "What to do, when, and for which project. Open a task for subtasks, dates and notes."}
        actions={
          projects.length > 0 && (
            <Select value={project} onChange={(e) => setProject(e.target.value)} aria-label="Filter by project">
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name || "Untitled project"}
                </option>
              ))}
            </Select>
          )
        }
      />
      <Tabs<TaskView>
        value={view}
        onChange={setView}
        tabs={[
          { value: "today", label: "Today", count: counts.today || undefined },
          { value: "upcoming", label: "Upcoming", count: counts.upcoming || undefined },
          { value: "someday", label: "No date", count: counts.someday || undefined },
          { value: "done", label: "Completed" },
          { value: "all", label: "All" },
        ]}
      />
      <QuickAddTask projectId={project || null} defaultDue={view === "today" ? todayKey() : ""} />
      {list.length ? (
        view === "upcoming" ? (
          // Upcoming is grouped by day so the week reads like an agenda.
          Array.from(new Set(list.map((t) => t.due))).map((day) => group(relativeDay(day), list.filter((t) => t.due === day)))
        ) : view === "today" && overdue.length ? (
          <>
            {group("Overdue", overdue, "tone-warning")}
            {dueToday.length > 0 && group("Today", dueToday)}
          </>
        ) : (
          <ul className="rows tasks">
            {list.map((t) => (
              <TaskRow key={t.id} task={t} defaultOpen={t.id === openId} />
            ))}
          </ul>
        )
      ) : (
        <EmptyState>
          {view === "today" ? "Nothing due today. Overdue tasks also show here." : view === "done" ? "No completed tasks yet." : "No tasks in this view."}
        </EmptyState>
      )}
    </div>
  );
}
