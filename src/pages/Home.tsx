// Dashboard: everything at a glance. Layout (DESIGN.md §6 "Dashboard"):
// greeting → 4 stat cards → activity + breakdown → projects + upcoming → today / inbox / ideas → continue + journal.
import { useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, CheckSquare, FolderKanban, Lightbulb, ListChecks, Plus, type LucideIcon } from "lucide-react";
import { useAppData } from "../data/store";
import { createIdea, createProject } from "../data/actions";
import { activityPerDay, byUpdated, checklistStats, describe, filterTasks, isOverdue, projectMilestones, projectProgress, scoreTotal } from "../data/selectors";
import { ARCHIVED_IDEA_STATUSES, INBOX_KINDS, PROJECT_STATUSES, colorVar, labelOf } from "../data/meta";
import type { AppData } from "../data/types";
import { Button, Segmented } from "../components/ui";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { ActivityChart, Donut, Meter } from "../components/Charts";
import { ProgressTimeline } from "../components/ProgressTimeline";
import { ProjectIcon } from "../components/Appearance";
import { useShell } from "../components/Shell";
import { addDays, daysUntil, excerpt, formatDay, formatLongDate, parseDateKey, timeAgo, todayKey } from "../lib/utils";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const WEEK_AGO = () => new Date(Date.now() - 7 * 864e5).toISOString();

function Stat({ to, icon: Icon, label, value, delta, meter, meterLabel }: { to: string; icon: LucideIcon; label: string; value: number; delta: string; meter: [number, number]; meterLabel: string }) {
  return (
    <Link to={to} className="stat">
      <span className="stat-head">
        <span className="stat-label">{label}</span>
        <span className="stat-icon" aria-hidden>
          <Icon size={15} strokeWidth={2} />
        </span>
      </span>
      <span className="stat-value">{value}</span>
      <span className="stat-foot">
        <span className="stat-delta">{delta}</span>
        <Meter value={meter[0]} max={meter[1]} label={meterLabel} />
      </span>
    </Link>
  );
}

function Card({ title, sub, icon: Icon, action, children, className }: { title: string; sub?: string; icon?: LucideIcon; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card dash-card ${className ?? ""}`}>
      <header className="dash-card-head">
        <div className="dash-card-titles">
          <h2 className="section-title">
            {Icon && <Icon size={16} strokeWidth={1.9} aria-hidden />}
            {title}
          </h2>
          {sub && <p className="dash-card-sub">{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

const ViewAll = ({ to, children = "View all" }: { to: string; children?: ReactNode }) => (
  <Link to={to} className="pill-link">
    {children}
  </Link>
);

type Breakdown = "tasks" | "ideas" | "projects";

function breakdown(d: AppData, kind: Breakdown, go: (to: string) => void) {
  if (kind === "tasks") {
    const tasks = Object.values(d.tasks);
    const today = todayKey();
    return {
      total: "tasks",
      data: [
        { key: "overdue", label: "Overdue", value: tasks.filter(isOverdue).length },
        { key: "today", label: "Due today", value: tasks.filter((t) => !t.done && t.due === today).length },
        { key: "upcoming", label: "Upcoming", value: tasks.filter((t) => !t.done && !!t.due && t.due > today).length },
        { key: "nodate", label: "No date", value: tasks.filter((t) => !t.done && !t.due).length },
        { key: "done", label: "Completed", value: tasks.filter((t) => t.done).length },
      ].map((x) => ({ ...x, onClick: () => go("/tasks") })),
    };
  }
  if (kind === "ideas") {
    const ideas = Object.values(d.ideas);
    const n = (...s: string[]) => ideas.filter((i) => s.includes(i.status)).length;
    return {
      total: "ideas",
      data: [
        { key: "raw", label: "Raw", value: n("raw") },
        { key: "exploring", label: "Exploring", value: n("exploring", "researching") },
        { key: "validated", label: "Validated", value: n("validated") },
        { key: "progress", label: "In progress", value: n("in_progress") },
        { key: "archived", label: "Archived", value: n(...ARCHIVED_IDEA_STATUSES) },
      ].map((x) => ({ ...x, onClick: () => go("/ideas") })),
    };
  }
  const projects = Object.values(d.projects);
  return {
    total: "projects",
    data: PROJECT_STATUSES.map((s) => ({ key: s.value, label: s.label, value: projects.filter((p) => p.status === s.value).length, onClick: () => go("/projects") })),
  };
}

export function HomePage() {
  const data = useAppData();
  const navigate = useNavigate();
  const { openCapture } = useShell();
  const [range, setRange] = useState<"14" | "30">("14");
  const [split, setSplit] = useState<Breakdown>("tasks");

  const ideas = useMemo(() => Object.values(data.ideas), [data.ideas]);
  const projects = useMemo(() => Object.values(data.projects), [data.projects]);
  const tasks = useMemo(() => Object.values(data.tasks), [data.tasks]);
  const checklists = Object.values(data.checklists);
  const inbox = useMemo(() => Object.values(data.inbox).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.inbox]);

  const weekAgo = WEEK_AGO();
  const today = useMemo(() => filterTasks(tasks, "today"), [tasks]);
  const openTasks = tasks.filter((t) => !t.done).length;
  const doneTasks = tasks.length - openTasks;
  const overdue = today.filter((t) => t.due < todayKey()).length;
  const doneThisWeek = tasks.filter((t) => t.done && t.doneAt >= weekAgo).length;
  const activeIdeas = ideas.filter((i) => !ARCHIVED_IDEA_STATUSES.includes(i.status));
  const scoredIdeas = activeIdeas.filter((i) => scoreTotal(i).scored > 0).length;
  const activeProjects = projects.filter((p) => p.status !== "archived").sort(byUpdated);
  const progress = activeProjects.reduce(
    (acc, p) => {
      const pr = projectProgress(data, p.id);
      return { done: acc.done + pr.done, total: acc.total + pr.total };
    },
    { done: 0, total: 0 },
  );
  const checklistTotals = checklists.reduce(
    (acc, c) => {
      const s = checklistStats(c);
      return { done: acc.done + s.done, total: acc.total + s.total };
    },
    { done: 0, total: 0 },
  );
  const newThisWeek = <T extends { createdAt: string }>(xs: T[]) => xs.filter((x) => x.createdAt >= weekAgo).length;

  const activity = useMemo(() => activityPerDay(data, Number(range)), [data, range]);
  const createdInRange = activity.reduce((n, d) => n + d.created, 0);
  const completedInRange = activity.reduce((n, d) => n + d.completed, 0);
  const parts = useMemo(() => breakdown(data, split, navigate), [data, split, navigate]);

  const recent = useMemo(
    () =>
      data.recent
        .map((r) => {
          const x = describe(data, r.collection, r.id);
          return x ? { ...x, at: r.at } : null;
        })
        .filter((x): x is NonNullable<typeof x> => !!x)
        .slice(0, 5),
    [data],
  );

  // Agenda for the next two weeks: dated tasks after today, plus project renewals and reviews.
  const upcoming = useMemo(() => {
    const t0 = todayKey();
    const end = addDays(t0, 14);
    const fromTasks = tasks
      .filter((t) => !t.done && t.due > t0 && t.due <= end)
      .map((t) => ({ key: t.id, date: t.due, title: t.title || "Untitled task", sub: t.projectId ? data.projects[t.projectId]?.name || "Untitled project" : "Task", to: `/tasks?open=${t.id}` }));
    const fromProjects = projects.flatMap((p) =>
      [
        p.renewalDate && daysUntil(p.renewalDate) <= 30 ? { key: p.id + "r", date: p.renewalDate, title: "Domain renewal", sub: p.name || "Untitled project", to: `/projects/${p.id}` } : null,
        p.nextReview && daysUntil(p.nextReview) <= 14 ? { key: p.id + "v", date: p.nextReview, title: "Project review", sub: p.name || "Untitled project", to: `/projects/${p.id}` } : null,
      ].filter((x): x is NonNullable<typeof x> => !!x),
    );
    return [...fromTasks, ...fromProjects].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  }, [tasks, projects, data.projects]);

  const topIdeas = useMemo(
    () =>
      [...activeIdeas]
        .map((i) => ({ i, s: scoreTotal(i) }))
        .sort((a, b) => b.s.total - a.s.total)
        .slice(0, 5),
    [activeIdeas],
  );

  const isEmpty = !ideas.length && !projects.length && !tasks.length && !inbox.length && !Object.keys(data.research).length && !checklists.length && !Object.keys(data.pins).length;
  const journalToday = data.journal[todayKey()]?.body.trim() ?? "";

  const summary = [
    today.length ? `${plural(today.length, "task")} for today${overdue ? ` (${overdue} overdue)` : ""}` : "Nothing due today",
    inbox.length ? `${inbox.length} in the inbox` : "",
    doneThisWeek ? `${doneThisWeek} done this week` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="page page-dash">
      <header className="dash-head">
        <div>
          <p className="dash-eyebrow">
            {greeting()} · {formatLongDate()}
          </p>
          <h1 className="page-title">Here's your workspace</h1>
          <p className="page-subtitle">{isEmpty ? "It's empty for now. Capture an idea to get going." : summary}</p>
        </div>
        <div className="page-actions">
          <Button icon={Lightbulb} onClick={() => navigate(`/ideas/${createIdea().id}`)}>
            New idea
          </Button>
          <Button icon={FolderKanban} onClick={() => navigate(`/projects/${createProject().id}`)}>
            New project
          </Button>
        </div>
      </header>

      {isEmpty ? (
        <section className="card welcome">
          <h2 className="section-title">Start here</h2>
          <ol className="welcome-steps">
            <li>
              <span className="welcome-n">1</span>
              <strong>Capture an idea</strong>
              <span className="muted small">
                Press <kbd>C</kbd> anywhere.
              </span>
              <Button size="sm" variant="primary" icon={Plus} onClick={() => openCapture({ kind: "idea" })}>
                Capture
              </Button>
            </li>
            <li>
              <span className="welcome-n">2</span>
              <strong>Collect research</strong>
              <span className="muted small">Links, notes, competitors.</span>
              <Link to="/research" className="pill-link">
                Open Research
              </Link>
            </li>
            <li>
              <span className="welcome-n">3</span>
              <strong>Run it as a project</strong>
              <span className="muted small">Checklists from a template.</span>
              <Link to="/templates" className="pill-link">
                See templates
              </Link>
            </li>
            <li>
              <span className="welcome-n">4</span>
              <strong>Pin inspiration</strong>
              <span className="muted small">Then connect things.</span>
              <Link to="/universe" className="pill-link">
                Open Universe
              </Link>
            </li>
          </ol>
        </section>
      ) : (
        <div className="dash">
          <div className="stats">
            <Stat
              to="/tasks"
              icon={CheckSquare}
              label="Open tasks"
              value={openTasks}
              delta={`${doneThisWeek} done this week`}
              meter={[doneTasks, tasks.length]}
              meterLabel="Share of tasks completed"
            />
            <Stat
              to="/ideas"
              icon={Lightbulb}
              label="Active ideas"
              value={activeIdeas.length}
              delta={`+${newThisWeek(ideas)} this week`}
              meter={[scoredIdeas, activeIdeas.length]}
              meterLabel="Share of active ideas scored"
            />
            <Stat
              to="/projects"
              icon={FolderKanban}
              label="Active projects"
              value={activeProjects.length}
              delta={progress.total ? `${Math.round((progress.done / progress.total) * 100)}% complete` : "No steps yet"}
              meter={[progress.done, progress.total]}
              meterLabel="Progress across active projects"
            />
            <Stat
              to="/checklists"
              icon={ListChecks}
              label="Checklist items left"
              value={checklistTotals.total - checklistTotals.done}
              delta={`${checklistTotals.done}/${checklistTotals.total} done`}
              meter={[checklistTotals.done, checklistTotals.total]}
              meterLabel="Checklist items done"
            />
          </div>

          <Card
            className="span-2"
            title="Activity"
            sub={`${createdInRange} created · ${completedInRange} tasks completed in the last ${range} days`}
            action={
              <Segmented<"14" | "30">
                label="Range"
                value={range}
                onChange={setRange}
                options={[
                  { value: "14", label: "14 days" },
                  { value: "30", label: "30 days" },
                ]}
              />
            }
          >
            <ul className="legend legend-top">
              <li className="legend-item">
                <span className="legend-shape actchart-key-completed" aria-hidden /> Tasks completed
              </li>
              <li className="legend-item">
                <span className="legend-shape actchart-key-created" aria-hidden /> Records created
              </li>
            </ul>
            <ActivityChart
              data={activity}
              caption={`Records created and tasks completed per day, last ${range} days`}
              formatLabel={(k, long) => formatDay(k, long ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "short" })}
            />
          </Card>

          <Card
            title="Breakdown"
            sub="By status."
            action={
              <Segmented<Breakdown>
                label="Breakdown"
                value={split}
                onChange={setSplit}
                options={[
                  { value: "tasks", label: "Tasks" },
                  { value: "ideas", label: "Ideas" },
                  { value: "projects", label: "Projects" },
                ]}
              />
            }
          >
            <Donut data={parts.data} totalLabel={parts.total} caption={`${parts.total} by status`} />
          </Card>

          <Card className="span-2" title="Projects" sub="Progress and milestones of active projects." action={<ViewAll to="/projects" />}>
            {activeProjects.length ? (
              <ul className={activeProjects.slice(0, 5).some((p) => p.icon) ? "dash-projects dash-projects-icons" : "dash-projects"}>
                {activeProjects.slice(0, 5).map((p) => {
                  const pr = projectProgress(data, p.id);
                  const pct = pr.total ? Math.round((pr.done / pr.total) * 100) : 0;
                  const ms = projectMilestones(data, p.id);
                  const color = colorVar(p.color, "var(--text)");
                  return (
                    <li key={p.id}>
                      <Link to={`/projects/${p.id}`} className="dash-project">
                        <span className="dash-project-name">
                          {p.icon ? <ProjectIcon project={p} size="md" /> : <span className="dash-project-noicon" aria-hidden />}
                          <span className="dash-project-text">
                            <span className="row-title">{p.name || "Untitled project"}</span>
                            <span className="dash-project-meta">
                              {labelOf(PROJECT_STATUSES, p.status)} · {pr.total ? `${pr.done}/${pr.total} steps` : "no steps yet"}
                            </span>
                          </span>
                        </span>
                        <span className="dash-project-bar">
                          <span className="bar-track">
                            <span className="bar-fill" style={{ width: `${pct}%` }} />
                          </span>
                          <span className="tabular small">{pct}%</span>
                        </span>
                        <span className="dash-project-tl">
                          {ms.length ? <ProgressTimeline milestones={ms} compact color={color} /> : <span className="muted small">Add a checklist to see milestones</span>}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="dash-empty">
                <p>No active projects.</p>
                <Button size="sm" onClick={() => navigate(`/projects/${createProject().id}`)}>
                  Create a project
                </Button>
              </div>
            )}
          </Card>

          <Card title="Upcoming" sub="Next two weeks." action={<ViewAll to="/tasks" />}>
            {upcoming.length ? (
              <ul className="agenda">
                {upcoming.map((u) => {
                  const d = parseDateKey(u.date);
                  return (
                    <li key={u.key}>
                      <Link to={u.to} className="agenda-row">
                        <span className="agenda-date">
                          <span>{formatDay(u.date)}</span>
                          <span className="muted">{d.toLocaleDateString(undefined, { weekday: "short" })}</span>
                        </span>
                        <span className="agenda-dot" aria-hidden />
                        <span className="agenda-text">
                          <span className="row-title">{u.title}</span>
                          <span className="muted small">{u.sub}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="dash-empty-line">Nothing scheduled in the next two weeks.</p>
            )}
          </Card>

          <Card title="Today" sub={today.length ? `${plural(today.length, "task")}${overdue ? `, ${overdue} overdue` : ""}` : "Nothing due."} action={<ViewAll to="/tasks">All tasks</ViewAll>}>
            {today.length > 0 && (
              <ul className="rows rows-flat tasks">
                {today.slice(0, 6).map((t) => (
                  <TaskRow key={t.id} task={t} showProject={false} />
                ))}
              </ul>
            )}
            <QuickAddTask defaultDue={todayKey()} />
          </Card>

          <Card title="Inbox" sub={inbox.length ? `${inbox.length} to sort` : "All clear."} action={<ViewAll to="/inbox">{inbox.length ? "Sort" : "Open"}</ViewAll>}>
            {inbox.length ? (
              <ul className="mini-list">
                {inbox.slice(0, 5).map((i) => (
                  <li key={i.id}>
                    <Link to="/inbox" className="mini-row">
                      <span className="kind-tag">{labelOf(INBOX_KINDS, i.kind)}</span>
                      <span className="row-title">{excerpt(i.text, 80) || "Empty"}</span>
                      <span className="row-meta">{timeAgo(i.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash-empty-line">
                Press <kbd>C</kbd> to capture a thought.
              </p>
            )}
          </Card>

          <Card title="Best ideas" sub="Active ideas by score." action={<ViewAll to="/ideas">Ranked</ViewAll>}>
            {topIdeas.length ? (
              <ul className="mini-list">
                {topIdeas.map(({ i, s }) => (
                  <li key={i.id}>
                    <Link to={`/ideas/${i.id}`} className="mini-row">
                      <span className="row-title">{i.title || "Untitled idea"}</span>
                      {s.scored ? (
                        <span className="score-mini">
                          <span className="bar-track">
                            <span className="bar-fill" style={{ width: `${(s.total / s.max) * 100}%` }} />
                          </span>
                          <span className="tabular small">
                            {s.total}/{s.max}
                          </span>
                        </span>
                      ) : (
                        <span className="row-meta">Not scored</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash-empty-line">Active ideas appear here, best score first.</p>
            )}
          </Card>

          <Card className="span-2" title="Continue" sub="Recently opened.">
            {recent.length ? (
              <ul className="mini-list">
                {recent.map((r) => (
                  <li key={r.route}>
                    <Link to={r.route} className="mini-row">
                      <span className="row-title">{r.title}</span>
                      <span className="row-meta hide-sm">{r.meta}</span>
                      <span className="row-meta">{timeAgo(r.at)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dash-empty-line">Things you open appear here.</p>
            )}
          </Card>

          <Card title="Journal" sub={journalToday ? "Written today." : "Not written today."}>
            <button type="button" className="journal-teaser" onClick={() => navigate(`/journal/${todayKey()}`)}>
              <span>{journalToday ? excerpt(journalToday, 160) : "Write about today: what you worked on, learned and want to explore."}</span>
              <span className="journal-teaser-go">
                {journalToday ? "Continue" : "Write"} <ArrowUpRight size={14} strokeWidth={1.9} aria-hidden />
              </span>
            </button>
          </Card>
        </div>
      )}
    </div>
  );
}

