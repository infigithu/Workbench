import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAppData } from "../data/store";
import { createProject } from "../data/actions";
import { PORTFOLIO_OPTIONS, PROJECT_STATUSES, labelOf, toneOf } from "../data/meta";
import { byUpdated, projectMilestones, projectProgress, tasksFor } from "../data/selectors";
import { colorVar } from "../data/meta";
import { Button, EmptyState, PageHeader, Status, Tabs } from "../components/ui";
import { ProjectIcon } from "../components/Appearance";
import { ProgressTimeline } from "../components/ProgressTimeline";
import { Ring } from "../components/Charts";
import { daysUntil, formatDay, hostname } from "../lib/utils";

type View = "active" | "renewals" | "archived" | "all";

export function ProjectsPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const [view, setView] = useState<View>("active");
  const all = useMemo(() => Object.values(data.projects).sort(byUpdated), [data.projects]);

  const list = useMemo(() => {
    if (view === "active") return all.filter((p) => p.status !== "archived");
    if (view === "archived") return all.filter((p) => p.status === "archived");
    if (view === "renewals")
      return all
        .filter((p) => p.domain || p.renewalDate || p.nextReview)
        .sort((a, b) => (a.renewalDate || a.nextReview || "9999").localeCompare(b.renewalDate || b.nextReview || "9999"));
    return all;
  }, [all, view]);

  const add = () => navigate(`/projects/${createProject().id}`);

  return (
    <div className="page page-wide">
      <PageHeader
        title="Projects"
        subtitle="Everything for a build in one place: tasks, checklists, research, inspiration and the operations record."
        actions={
          <Button variant="primary" icon={Plus} onClick={add}>
            New project
          </Button>
        }
      />
      <Tabs<View>
        value={view}
        onChange={setView}
        tabs={[
          { value: "active", label: "Active", count: all.filter((p) => p.status !== "archived").length },
          { value: "renewals", label: "Renewals & reviews" },
          { value: "archived", label: "Archived" },
          { value: "all", label: "All" },
        ]}
      />
      {!all.length ? (
        <EmptyState action={<Button onClick={add}>Create a project</Button>}>No projects yet. You can also start one from a validated idea.</EmptyState>
      ) : view === "renewals" ? (
        list.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Domain</th>
                  <th>Renewal</th>
                  <th>Next review</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <Link to={`/projects/${p.id}`} className="inline-icon">
                        <ProjectIcon project={p} size="sm" />
                        {p.name || "Untitled project"}
                      </Link>
                    </td>
                    <td>{hostname(p.domain.startsWith("http") ? p.domain : `https://${p.domain}`) || p.domain || "—"}</td>
                    <td className={p.renewalDate && daysUntil(p.renewalDate) <= 30 ? "tone-warning" : ""}>{p.renewalDate ? formatDay(p.renewalDate, { day: "numeric", month: "short", year: "numeric" }) : "—"}</td>
                    <td className={p.nextReview && daysUntil(p.nextReview) <= 0 ? "tone-warning" : ""}>{p.nextReview ? formatDay(p.nextReview, { day: "numeric", month: "short", year: "numeric" }) : "—"}</td>
                    <td>{p.portfolio ? labelOf(PORTFOLIO_OPTIONS, p.portfolio) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState>Add a domain, renewal date or review date to a project to track it here.</EmptyState>
        )
      ) : list.length ? (
        <ul className="project-cards">
          {list.map((p) => {
            const pr = projectProgress(data, p.id);
            const ms = projectMilestones(data, p.id);
            const open = tasksFor(data, { projectId: p.id }).filter((t) => !t.done).length;
            const color = colorVar(p.color, "var(--accent)");
            return (
              <li key={p.id}>
                <Link to={`/projects/${p.id}`} className="card project-card" style={{ ["--p-color" as string]: color }}>
                  <span className="project-card-head">
                    <ProjectIcon project={p} size="md" />
                    <span className="project-card-title">
                      <span className="row-title">{p.name || "Untitled project"}</span>
                      <Status tone={toneOf(PROJECT_STATUSES, p.status)}>{labelOf(PROJECT_STATUSES, p.status)}</Status>
                    </span>
                    <Ring value={pr.done} max={pr.total} size={44} color={color} label={`${p.name || "Project"} progress`} />
                  </span>
                  {p.description && <span className="row-sub">{p.description}</span>}
                  {ms.length > 0 && <ProgressTimeline milestones={ms} compact color={color} />}
                  <span className="project-card-meta small muted">
                    <span>
                      {pr.done}/{pr.total} done
                    </span>
                    <span>
                      {open} open task{open === 1 ? "" : "s"}
                    </span>
                    {p.portfolio && <span>{labelOf(PORTFOLIO_OPTIONS, p.portfolio)}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>No projects in this view.</EmptyState>
      )}
    </div>
  );
}
