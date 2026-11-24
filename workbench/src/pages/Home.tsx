import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CornerDownLeft } from "lucide-react";
import { useAppData } from "../data/store";
import { captureInbox } from "../data/actions";
import { byUpdated, checklistProgress, describe, filterTasks, scoreTotal } from "../data/selectors";
import { IDEA_STATUSES, ARCHIVED_IDEA_STATUSES, PROJECT_STATUSES, labelOf, toneOf } from "../data/meta";
import { EmptyState, ProgressBar, Section, Status } from "../components/ui";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { useFeedback } from "../components/feedback";
import { excerpt, formatLongDate, timeAgo, todayKey, daysUntil, formatDay } from "../lib/utils";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export function HomePage() {
  const data = useAppData();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [capture, setCapture] = useState("");

  const today = useMemo(() => filterTasks(Object.values(data.tasks), "today"), [data.tasks]);
  const inbox = useMemo(() => Object.values(data.inbox).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [data.inbox]);
  const ideas = useMemo(
    () => Object.values(data.ideas).filter((i) => !ARCHIVED_IDEA_STATUSES.includes(i.status)).sort(byUpdated).slice(0, 5),
    [data.ideas],
  );
  const projects = useMemo(
    () => Object.values(data.projects).filter((p) => p.status !== "archived").sort(byUpdated).slice(0, 5),
    [data.projects],
  );
  const research = useMemo(() => Object.values(data.research).sort(byUpdated).slice(0, 5), [data.research]);
  const recent = useMemo(
    () =>
      data.recent
        .map((r) => describe(data, r.collection, r.id))
        .filter((x): x is NonNullable<typeof x> => !!x)
        .slice(0, 5),
    [data],
  );
  const dueSoon = useMemo(
    () =>
      Object.values(data.projects).flatMap((p) =>
        [
          p.renewalDate && daysUntil(p.renewalDate) <= 30 ? { p, what: "Domain renewal", date: p.renewalDate } : null,
          p.nextReview && daysUntil(p.nextReview) <= 7 ? { p, what: "Review", date: p.nextReview } : null,
        ].filter((x): x is { p: typeof p; what: string; date: string } => !!x),
      ),
    [data.projects],
  );
  const journal = data.journal[todayKey()];

  const submit = () => {
    if (!capture.trim()) return;
    captureInbox(capture);
    setCapture("");
    toast("Captured to Inbox");
  };

  return (
    <div className="page home">
      <header className="home-head">
        <p className="muted">{formatLongDate()}</p>
        <h1 className="page-title">{greeting()}</h1>
      </header>

      <form
        className="home-capture"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <textarea
          className="home-capture-input"
          value={capture}
          rows={2}
          placeholder="What's on your mind? Capture a thought, link or task. Sort it later."
          aria-label="Quick capture"
          onChange={(e) => setCapture(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <button type="submit" className="btn btn-primary btn-sm" disabled={!capture.trim()}>
          <CornerDownLeft size={14} strokeWidth={1.75} aria-hidden /> Capture
        </button>
      </form>

      <div className="home-grid">
        <div className="home-col">
          <Section title="Today" actions={<Link to="/tasks" className="link-quiet small">All tasks</Link>}>
            {today.length ? (
              <ul className="rows tasks">
                {today.slice(0, 8).map((t) => (
                  <TaskRow key={t.id} task={t} />
                ))}
              </ul>
            ) : (
              <p className="muted small pad-y">Nothing due today.</p>
            )}
            <QuickAddTask defaultDue={todayKey()} />
          </Section>

          <Section title="Ideas in play" actions={<Link to="/ideas" className="link-quiet small">All ideas</Link>}>
            {ideas.length ? (
              <ul className="rows">
                {ideas.map((i) => {
                  const s = scoreTotal(i);
                  return (
                    <li key={i.id} className="row">
                      <Link to={`/ideas/${i.id}`} className="row-main">
                        <span className="row-title">{i.title || "Untitled idea"}</span>
                        <Status tone={toneOf(IDEA_STATUSES, i.status)}>{labelOf(IDEA_STATUSES, i.status)}</Status>
                        <span className="row-meta">{s.scored ? `${s.total}/${s.max}` : "Not scored"}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <EmptyState action={<Link to="/ideas" className="btn btn-default btn-sm">Add an idea</Link>}>No ideas yet.</EmptyState>
            )}
          </Section>

          <Section title="Active projects" actions={<Link to="/projects" className="link-quiet small">All projects</Link>}>
            {projects.length ? (
              <ul className="rows">
                {projects.map((p) => {
                  const pr = checklistProgress(p);
                  return (
                    <li key={p.id} className="row">
                      <Link to={`/projects/${p.id}`} className="row-main">
                        <span className="row-title">{p.name || "Untitled project"}</span>
                        <Status tone={toneOf(PROJECT_STATUSES, p.status)}>{labelOf(PROJECT_STATUSES, p.status)}</Status>
                        <span className="row-progress">
                          <ProgressBar value={pr.done} max={pr.total} label="Checklist progress" />
                          <span className="row-meta">
                            {pr.done}/{pr.total}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="muted small pad-y">No active projects. Promote a validated idea to start one.</p>
            )}
          </Section>
        </div>

        <div className="home-col">
          <Section title="Inbox" actions={<Link to="/inbox" className="link-quiet small">{inbox.length ? `Sort ${inbox.length}` : "Open"}</Link>}>
            {inbox.length ? (
              <ul className="rows">
                {inbox.slice(0, 5).map((i) => (
                  <li key={i.id} className="row">
                    <Link to="/inbox" className="row-main">
                      <span className="row-title">{excerpt(i.text, 80)}</span>
                      <span className="row-meta">{timeAgo(i.createdAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small pad-y">Inbox is clear.</p>
            )}
          </Section>

          {dueSoon.length > 0 && (
            <Section title="Coming up">
              <ul className="rows">
                {dueSoon.map(({ p, what, date }) => (
                  <li key={p.id + what} className="row">
                    <Link to={`/projects/${p.id}`} className="row-main">
                      <span className="row-title">
                        {what}: {p.name || "Untitled project"}
                      </span>
                      <span className={daysUntil(date) < 0 ? "row-meta tone-warning" : "row-meta"}>{formatDay(date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Continue">
            {recent.length ? (
              <ul className="rows">
                {recent.map((r) => (
                  <li key={r.route} className="row">
                    <Link to={r.route} className="row-main">
                      <span className="row-title">{r.title}</span>
                      <span className="row-meta">{r.meta}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small pad-y">Things you open appear here.</p>
            )}
          </Section>

          <Section title="Recent research" actions={<Link to="/research" className="link-quiet small">Library</Link>}>
            {research.length ? (
              <ul className="rows">
                {research.map((r) => (
                  <li key={r.id} className="row">
                    <Link to={`/research/${r.id}`} className="row-main">
                      <span className="row-title">{r.title || r.url || "Untitled"}</span>
                      <span className="row-meta">{timeAgo(r.updatedAt)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted small pad-y">Saved research appears here.</p>
            )}
          </Section>

          <Section title="Today's journal">
            <button type="button" className="journal-teaser" onClick={() => navigate(`/journal/${todayKey()}`)}>
              <span>{journal?.body.trim() ? excerpt(journal.body, 160) : "Write about today: what you worked on, learned and want to explore."}</span>
              <ArrowRight size={14} strokeWidth={1.75} aria-hidden />
            </button>
          </Section>
        </div>
      </div>
    </div>
  );
}
