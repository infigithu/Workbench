// Global checklists (not tied to a project) plus an overview of every project's checklists.
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAppData } from "../data/store";
import { createChecklist } from "../data/actions";
import { checklistStats, checklistsFor } from "../data/selectors";
import { colorVar } from "../data/meta";
import { Button, EmptyState, PageHeader, ProgressBar, Section } from "../components/ui";
import { ChecklistCard } from "../components/ChecklistCard";
import { TemplatePicker } from "../components/TemplatePicker";
import { ProjectIcon } from "../components/Appearance";

export function ChecklistsPage() {
  const data = useAppData();
  const location = useLocation();
  const [picking, setPicking] = useState(false);
  const global = checklistsFor(data, null);
  const projectLists = useMemo(
    () =>
      Object.values(data.checklists)
        .filter((c) => c.projectId && data.projects[c.projectId])
        .sort((a, b) => (data.projects[a.projectId!].name || "").localeCompare(data.projects[b.projectId!].name || "")),
    [data.checklists, data.projects],
  );

  useEffect(() => {
    const id = location.hash.slice(1);
    if (id) setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start", behavior: "smooth" }), 30);
  }, [location.hash]);

  return (
    <div className="page">
      <PageHeader
        title="Checklists"
        subtitle="Reusable routines and global lists. Project checklists live inside each project; build your own or start from a template."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setPicking(true)}>
            New checklist
          </Button>
        }
      />

      <Section title="Global checklists">
        {global.length ? (
          <div className="checklist-stack">
            {global.map((c) => (
              <ChecklistCard key={c.id} checklist={c} />
            ))}
          </div>
        ) : (
          <EmptyState action={<Button onClick={() => setPicking(true)}>Create one</Button>}>Global checklists are for routines that aren't tied to one project, like a weekly review.</EmptyState>
        )}
      </Section>

      <Section title="In projects">
        {projectLists.length ? (
          <ul className="rows">
            {projectLists.map((c) => {
              const p = data.projects[c.projectId!];
              const s = checklistStats(c);
              return (
                <li key={c.id} className="row">
                  <Link to={`/projects/${p.id}?tab=checklists`} className="row-main" style={{ ["--p-color" as string]: colorVar(p.color, "var(--accent)") }}>
                    <ProjectIcon project={p} size="sm" />
                    <span className="row-title">{c.title || "Checklist"}</span>
                    <span className="row-meta">{p.name || "Untitled project"}</span>
                    <span className="row-progress">
                      <ProgressBar value={s.done} max={s.total} label={`${c.title} progress`} />
                      <span className="row-meta tabular">
                        {s.done}/{s.total}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small pad-y">No project has a checklist yet. Open a project and choose Checklists.</p>
        )}
      </Section>

      <TemplatePicker open={picking} kind="checklist" title="New global checklist" onClose={() => setPicking(false)} onPick={(t) => createChecklist({ templateId: t?.id, title: t ? undefined : "Checklist" })} />
    </div>
  );
}
