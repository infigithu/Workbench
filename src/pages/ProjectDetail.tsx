import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, ChevronDown, ChevronRight, ExternalLink, Plus, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { createResearch, deleteProject, linkResearch, logActivity, toggleChecklist, updateIdea, updateProject } from "../data/actions";
import { IDEA_STATUSES, OPS_FIELDS, PORTFOLIO_OPTIONS, PROJECT_STATUSES, RESEARCH_KINDS, labelOf, toneOf } from "../data/meta";
import type { Portfolio, Project, ProjectStatus } from "../data/types";
import { checklistProgress, ideasForProject, researchForProject, tasksFor } from "../data/selectors";
import { CHECKLIST } from "../content/handbook";
import { AutoTextarea, Button, EmptyState, Field, IconButton, Input, ProgressBar, Section, Select, Status, Tabs } from "../components/ui";
import { MarkdownEditor } from "../components/Markdown";
import { TagInput } from "../components/TagInput";
import { LinkList } from "../components/LinkList";
import { Picker } from "../components/Picker";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { useFeedback } from "../components/feedback";
import { DetailTop, MissingRecord, TitleInput, useTouchRecent } from "./shared";
import { cx, hostname, safeHref, timeAgo } from "../lib/utils";

type Tab = "overview" | "work" | "checklist" | "ops" | "activity";

export function ProjectDetailPage() {
  const { id = "" } = useParams();
  const data = useAppData();
  const project = data.projects[id];
  useTouchRecent("projects", id, !!project);
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();

  if (!project) return <MissingRecord what="project" back="/projects" />;
  const set = (patch: Partial<Project>) => updateProject(id, patch);
  const pr = checklistProgress(project);
  const openTasks = tasksFor(data, { projectId: id }).filter((t) => !t.done).length;
  const domainHref = safeHref(project.domain);

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this project?",
      message: "Linked ideas, research and tasks are kept but unlinked. This can't be undone.",
      confirmLabel: "Delete project",
      danger: true,
    });
    if (!ok) return;
    deleteProject(id);
    toast("Project deleted");
    navigate("/projects");
  };

  return (
    <div className="page">
      <DetailTop back="/projects" backLabel="Projects" updatedAt={project.updatedAt} actions={<IconButton icon={Trash2} label="Delete project" onClick={remove} />} />
      <TitleInput value={project.name} onChange={(name) => set({ name })} placeholder="Project name" />
      <AutoTextarea className="subtitle-input" value={project.description} minRows={1} placeholder="What is this project and who is it for?" aria-label="Description" onChange={(e) => set({ description: e.target.value })} />

      <div className="props">
        <Field label="Status">
          <Select value={project.status} onChange={(e) => set({ status: e.target.value as ProjectStatus })}>
            {PROJECT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Portfolio decision" hint={project.portfolio ? PORTFOLIO_OPTIONS.find((o) => o.value === project.portfolio)?.hint : undefined}>
          <Select value={project.portfolio ?? ""} onChange={(e) => set({ portfolio: (e.target.value || null) as Portfolio })}>
            <option value="">Not decided</option>
            {PORTFOLIO_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Domain">
          <div className="input-with-action">
            <Input value={project.domain} onChange={(e) => set({ domain: e.target.value })} placeholder="example.com" />
            {domainHref && (
              <a className="icon-btn" href={domainHref} target="_blank" rel="noopener noreferrer" aria-label="Open site" title="Open site">
                <ExternalLink size={14} strokeWidth={1.75} />
              </a>
            )}
          </div>
        </Field>
        <Field label="Renewal date">
          <Input type="date" value={project.renewalDate} onChange={(e) => set({ renewalDate: e.target.value })} />
        </Field>
        <Field label="Next review">
          <Input type="date" value={project.nextReview} onChange={(e) => set({ nextReview: e.target.value })} />
        </Field>
        <Field label="Progress">
          <button type="button" className="score-pill" onClick={() => setTab("checklist")}>
            <ProgressBar value={pr.done} max={pr.total} label="Checklist progress" />
            <span className="small">
              {pr.done}/{pr.total}
            </span>
          </button>
        </Field>
        <Field label="Tags" wide>
          <TagInput value={project.tags} onChange={(tags) => set({ tags })} />
        </Field>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "work", label: "Ideas, research & tasks", count: openTasks || undefined },
          { value: "checklist", label: "Launch checklist" },
          { value: "ops", label: "Operations record" },
          { value: "activity", label: "Activity" },
        ]}
      />

      {tab === "overview" && (
        <>
          <Section>
            <MarkdownEditor label="Project notes" value={project.notes} onChange={(notes) => set({ notes })} preferRead placeholder="Plan, decisions, spec, anything. Markdown supported." />
          </Section>
          <Section title="Important links">
            <LinkList value={project.links} onChange={(links) => set({ links })} />
          </Section>
        </>
      )}
      {tab === "work" && <WorkTab projectId={id} />}
      {tab === "checklist" && <ChecklistTab project={project} />}
      {tab === "ops" && <OpsTab project={project} />}
      {tab === "activity" && <ActivityTab project={project} />}
    </div>
  );
}

function WorkTab({ projectId }: { projectId: string }) {
  const data = useAppData();
  const navigate = useNavigate();
  const [picker, setPicker] = useState<"ideas" | "research" | null>(null);
  const ideas = ideasForProject(data, projectId);
  const research = researchForProject(data, projectId);
  const tasks = tasksFor(data, { projectId });
  const ideaOptions = useMemo(() => Object.values(data.ideas).map((i) => ({ id: i.id, label: i.title || "Untitled idea", meta: labelOf(IDEA_STATUSES, i.status) })), [data.ideas]);
  const researchOptions = useMemo(
    () => Object.values(data.research).map((r) => ({ id: r.id, label: r.title || r.url || "Untitled", meta: labelOf(RESEARCH_KINDS, r.kind) })),
    [data.research],
  );

  return (
    <>
      <Section title="Tasks">
        {tasks.length > 0 && (
          <ul className="rows tasks">
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} showProject={false} />
            ))}
          </ul>
        )}
        <QuickAddTask projectId={projectId} />
      </Section>

      <Section
        title="Ideas"
        actions={
          <Button size="sm" onClick={() => setPicker("ideas")}>
            Link idea
          </Button>
        }
      >
        {ideas.length ? (
          <ul className="rows">
            {ideas.map((i) => (
              <li key={i.id} className="row">
                <Link to={`/ideas/${i.id}`} className="row-main">
                  <span className="row-title">{i.title || "Untitled idea"}</span>
                  <Status tone={toneOf(IDEA_STATUSES, i.status)}>{labelOf(IDEA_STATUSES, i.status)}</Status>
                </Link>
                <IconButton icon={Trash2} label="Unlink idea" size="sm" onClick={() => updateIdea(i.id, { projectId: null })} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small pad-y">No ideas linked.</p>
        )}
      </Section>

      <Section
        title="Research & resources"
        actions={
          <>
            <Button size="sm" onClick={() => setPicker("research")}>
              Link existing
            </Button>
            <Button size="sm" icon={Plus} onClick={() => navigate(`/research/${createResearch({ projectIds: [projectId] }).id}`)}>
              New
            </Button>
          </>
        }
      >
        {research.length ? (
          <ul className="rows">
            {research.map((r) => (
              <li key={r.id} className="row">
                <Link to={`/research/${r.id}`} className="row-main">
                  <span className="row-title">{r.title || r.url || "Untitled"}</span>
                  <span className="row-meta">{labelOf(RESEARCH_KINDS, r.kind)}</span>
                  {r.url && <span className="row-meta hide-sm">{hostname(r.url)}</span>}
                </Link>
                <IconButton icon={Trash2} label="Unlink" size="sm" onClick={() => linkResearch(r.id, { projectId }, false)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small pad-y">No research linked.</p>
        )}
      </Section>

      <Picker
        open={picker === "ideas"}
        title="Link ideas to this project"
        options={ideaOptions}
        selected={ideas.map((i) => i.id)}
        onToggle={(ideaId, on) => {
          updateIdea(ideaId, { projectId: on ? projectId : null });
          if (on) logActivity(projectId, `Linked idea: ${data.ideas[ideaId]?.title || "Untitled"}`);
        }}
        onClose={() => setPicker(null)}
      />
      <Picker
        open={picker === "research"}
        title="Link research"
        options={researchOptions}
        selected={research.map((r) => r.id)}
        onToggle={(rid, on) => linkResearch(rid, { projectId }, on)}
        onClose={() => setPicker(null)}
      />
    </>
  );
}

function ChecklistTab({ project }: { project: Project }) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  return (
    <Section>
      <p className="field-hint">From the handbook's master checklist. Use it before launch and during periodic reviews.</p>
      <div className="checklist-sections">
        {CHECKLIST.map((sec) => {
          const done = sec.items.filter((i) => project.checklist[i.key]).length;
          const isOpen = !closed[sec.letter];
          return (
            <div key={sec.letter} className="checklist-section">
              <button type="button" className="checklist-head" aria-expanded={isOpen} onClick={() => setClosed((c) => ({ ...c, [sec.letter]: isOpen }))}>
                {isOpen ? <ChevronDown size={14} strokeWidth={1.75} aria-hidden /> : <ChevronRight size={14} strokeWidth={1.75} aria-hidden />}
                <span className="checklist-title">
                  {sec.letter}. {sec.title}
                </span>
                <span className={cx("small", done === sec.items.length ? "tone-success" : "muted")}>
                  {done}/{sec.items.length}
                </span>
              </button>
              {isOpen && (
                <>
                  <ul className="checklist">
                    {sec.items.map((item) => (
                      <li key={item.key}>
                        <label className="check-row">
                          <input type="checkbox" className="checkbox" checked={!!project.checklist[item.key]} onChange={() => toggleChecklist(project.id, item.key, item.label)} />
                          <span>{item.label}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  {sec.chapter && (
                    <Link to={`/knowledge/${sec.chapter}`} className="link-quiet small inline-icon checklist-ref">
                      <BookOpen size={12} strokeWidth={1.75} aria-hidden /> Read the guidance
                    </Link>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function OpsTab({ project }: { project: Project }) {
  return (
    <Section
      title="Operations record"
      actions={
        <Link to="/knowledge/module-10#104-keep-a-project-operations-record" className="link-quiet small inline-icon">
          <BookOpen size={12} strokeWidth={1.75} aria-hidden /> Why this matters
        </Link>
      }
    >
      <p className="field-hint">Reduces dependence on memory. Domain, renewal and review dates are set at the top of the page.</p>
      <div className="grid-2">
        {OPS_FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <Input value={project.ops[f.key]} onChange={(e) => updateProject(project.id, { ops: { ...project.ops, [f.key]: e.target.value } })} />
          </Field>
        ))}
      </div>
    </Section>
  );
}

function ActivityTab({ project }: { project: Project }) {
  const [note, setNote] = useState("");
  return (
    <Section title="Activity">
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          logActivity(project.id, note.trim(), "manual");
          setNote("");
        }}
      >
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Post an update: what changed, what you decided…" aria-label="Project update" />
        <Button type="submit" disabled={!note.trim()}>
          Post
        </Button>
      </form>
      {project.activity.length ? (
        <ul className="activity">
          {project.activity.map((a) => (
            <li key={a.id} className={cx("activity-item", a.source === "manual" && "activity-manual")}>
              <span>{a.text}</span>
              <span className="muted small" title={new Date(a.at).toLocaleString()}>
                {timeAgo(a.at)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No activity yet.</EmptyState>
      )}
    </Section>
  );
}
