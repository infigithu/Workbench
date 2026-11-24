import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppData } from "../data/store";
import { filterTasks, type TaskView } from "../data/selectors";
import { EmptyState, PageHeader, Select, Tabs } from "../components/ui";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { todayKey } from "../lib/utils";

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

  return (
    <div className="page">
      <PageHeader
        title="Tasks"
        subtitle="Lightweight: what to do, when, and for which project."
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
        <ul className="rows tasks">
          {list.map((t) => (
            <TaskRow key={t.id} task={t} defaultOpen={t.id === openId} />
          ))}
        </ul>
      ) : (
        <EmptyState>
          {view === "today" ? "Nothing due today. Overdue tasks also show here." : view === "done" ? "No completed tasks yet." : "No tasks in this view."}
        </EmptyState>
      )}
    </div>
  );
}
