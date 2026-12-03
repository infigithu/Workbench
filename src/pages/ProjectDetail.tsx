import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BookOpen, ExternalLink, MoreHorizontal, Palette, Plus, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { createBoard, createChecklist, createResearch, deleteBoard, deleteProject, linkResearch, logActivity, updateBoard, updateIdea, updateProject } from "../data/actions";
import { IDEA_STATUSES, OPS_FIELDS, PORTFOLIO_OPTIONS, PROJECT_STATUSES, RESEARCH_KINDS, colorVar, labelOf, toneOf } from "../data/meta";
import type { Portfolio, Project, ProjectStatus } from "../data/types";
import { boardsFor, checklistsFor, ideasForProject, pinsFor, projectMilestones, projectProgress, researchForProject, tasksFor } from "../data/selectors";
import { AutoTextarea, Button, EmptyState, Field, IconButton, Input, Menu, Section, Select, Status, Tabs } from "../components/ui";
import { MarkdownEditor } from "../components/Markdown";
import { TagInput } from "../components/TagInput";
import { LinkList } from "../components/LinkList";
import { Picker } from "../components/Picker";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { useFeedback } from "../components/feedback";
import { AppearanceModal, ProjectIcon } from "../components/Appearance";
import { ProgressTimeline } from "../components/ProgressTimeline";
import { Ring } from "../components/Charts";
import { ChecklistCard } from "../components/ChecklistCard";
import { TemplatePicker } from "../components/TemplatePicker";
import { BoardView } from "../components/BoardView";
import { DetailTop, MissingRecord, TitleInput, useTouchRecent } from "./shared";
import { cx, hostname, safeHref, timeAgo } from "../lib/utils";

type Tab = "overview" | "work" | "checklists" | "inspiration" | "details" | "activity";
const TABS: Tab[] = ["overview", "work", "checklists", "inspiration", "details", "activity"];

export function ProjectDetailPage() {
  const { id = "" } = useParams();
  const data = useAppData();
  const project = data.projects[id];
  useTouchRecent("projects", id, !!project);
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get("tab") as Tab) ? params.get("tab") : "overview") as Tab;
  const setTab = (t: Tab) => setParams(t === "overview" ? {} : { tab: t }, { replace: true });
  const [appearance, setAppearance] = useState(false);
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();

  if (!project) return <MissingRecord what="project" back="/projects" />;
  const set = (patch: Partial<Project>) => updateProject(id, patch);
  const openTasks = tasksFor(data, { projectId: id }).filter((t) => !t.done).length;
  const checklistCount = checklistsFor(data, id).length;
  const pinCount = boardsFor(data, id).reduce((n, b) => n + pinsFor(data, b.id).length, 0);

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this project?",
      message: "Its checklists are deleted. Linked ideas, research and tasks are kept but unlinked, and its inspiration boards become global boards. This can't be undone.",
      confirmLabel: "Delete project",
      danger: true,
    });
    if (!ok) return;
    deleteProject(id);
    toast("Project deleted");
    navigate("/projects");
  };

  return (
    <div className="page" style={{ ["--p-color" as string]: colorVar(project.color, "var(--accent)") }}>
      <DetailTop
        back="/projects"
        backLabel="Projects"
        updatedAt={project.updatedAt}
        actions={
          <Menu
            label="Project options"
            icon={MoreHorizontal}
            size="md"
            items={[
              { label: project.icon ? "Change icon and colour" : "Add icon and colour", icon: Palette, onSelect: () => setAppearance(true) },
              { label: "Delete project", icon: Trash2, danger: true, onSelect: remove },
            ]}
          />
        }
      />
      <div className="title-row">
        {project.icon && (
          <button type="button" className="title-icon-btn" onClick={() => setAppearance(true)} aria-label="Change icon and colour" title="Change icon and colour">
            <ProjectIcon project={project} size="lg" />
          </button>
        )}
        <TitleInput value={project.name} onChange={(name) => set({ name })} placeholder="Project name" />
      </div>
      <AutoTextarea className="subtitle-input" value={project.description} minRows={1} placeholder="What is this project and who is it for?" aria-label="Description" onChange={(e) => set({ description: e.target.value })} />

      <div className="props props-3">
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
        <Field label="Tags">
          <TagInput value={project.tags} onChange={(tags) => set({ tags })} />
        </Field>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "work", label: "Tasks & research", count: openTasks || undefined },
          { value: "checklists", label: "Checklists", count: checklistCount || undefined },
          { value: "inspiration", label: "Inspiration", count: pinCount || undefined },
          { value: "details", label: "Details" },
          { value: "activity", label: "Activity" },
        ]}
      />

      {tab === "overview" && <OverviewTab project={project} onOpenChecklists={() => setTab("checklists")} />}
      {tab === "work" && <WorkTab projectId={id} />}
      {tab === "checklists" && <ChecklistsTab projectId={id} />}
      {tab === "inspiration" && <InspirationTab projectId={id} />}
      {tab === "details" && <DetailsTab project={project} />}
      {tab === "activity" && <ActivityTab project={project} />}

      <AppearanceModal open={appearance} project={project} onChange={(patch) => set(patch)} onClose={() => setAppearance(false)} />
    </div>
  );
}

function OverviewTab({ project, onOpenChecklists }: { project: Project; onOpenChecklists: () => void }) {
  const data = useAppData();
  const ms = projectMilestones(data, project.id);
  const pr = projectProgress(data, project.id);
  const color = colorVar(project.color, "var(--accent)");
  const next = ms.find((m) => m.done < m.total);
  return (
    <>
      <Section>
        <div className="card progress-card">
          <div className="progress-card-head">
            <Ring value={pr.done} max={pr.total} color={color} label="Project progress" />
            <div>
              <h2 className="section-title">Progress</h2>
              <p className="muted small">
                {pr.total
                  ? `${pr.done} of ${pr.total} checklist items and tasks done${next ? ` · next up: ${next.label}` : " · everything is done"}`
                  : "Add a checklist or tasks to track progress here."}
              </p>
            </div>
            <Button size="sm" className="push-right" onClick={onOpenChecklists}>
              {ms.length ? "Open checklists" : "Add a checklist"}
            </Button>
          </div>
          {ms.length > 0 && <ProgressTimeline milestones={ms} color={color} onSelect={(m) => (m.id === "tasks" ? undefined : onOpenChecklists())} />}
        </div>
      </Section>
      <Section>
        <MarkdownEditor label="Project notes" value={project.notes} onChange={(notes) => updateProject(project.id, { notes })} preferRead placeholder="Plan, decisions, spec, anything. Markdown, code blocks, images and videos work." />
      </Section>
      <Section title="Important links">
        <LinkList value={project.links} onChange={(links) => updateProject(project.id, { links })} />
      </Section>
    </>
  );
}

function ChecklistsTab({ projectId }: { projectId: string }) {
  const data = useAppData();
  const [picking, setPicking] = useState(false);
  const lists = checklistsFor(data, projectId);
  return (
    <Section
      title="Checklists"
      actions={
        lists.length > 0 && (
          <Button size="sm" icon={Plus} onClick={() => setPicking(true)}>
            Add checklist
          </Button>
        )
      }
    >
      {lists.length ? (
        <div className="checklist-stack">
          {lists.map((c) => (
            <ChecklistCard key={c.id} checklist={c} />
          ))}
        </div>
      ) : (
        <EmptyState action={<Button variant="primary" icon={Plus} onClick={() => setPicking(true)}>Add a checklist</Button>}>
          Start from a template (like the handbook launch checklist) or build your own.
        </EmptyState>
      )}
      <TemplatePicker open={picking} kind="checklist" title="Add a checklist" onClose={() => setPicking(false)} onPick={(t) => createChecklist({ projectId, templateId: t?.id, title: t ? undefined : "Checklist" })} />
    </Section>
  );
}

function InspirationTab({ projectId }: { projectId: string }) {
  const data = useAppData();
  const { confirm, toast } = useFeedback();
  const navigate = useNavigate();
  const boards = boardsFor(data, projectId);
  const [active, setActive] = useState<string>("");
  const current = boards.find((b) => b.id === active) ?? boards[0];
  const project = data.projects[projectId];

  if (!current)
    return (
      <Section>
        <EmptyState action={<Button variant="primary" icon={Plus} onClick={() => setActive(createBoard({ projectId, title: `${project?.name || "Project"} moodboard` }).id)}>Create a board</Button>}>
          Collect screenshots, videos, links, colours and snippets that inspire this project.
        </EmptyState>
      </Section>
    );

  return (
    <Section>
      <div className="board-switch">
        <div className="chips" role="tablist" aria-label="Boards">
          {boards.map((b) => (
            <button key={b.id} type="button" role="tab" aria-selected={b.id === current.id} className={cx("chip", b.id === current.id && "chip-selected")} onClick={() => setActive(b.id)}>
              {b.title || "Board"} <span className="muted">{pinsFor(data, b.id).length}</span>
            </button>
          ))}
          <Button size="sm" variant="ghost" icon={Plus} onClick={() => setActive(createBoard({ projectId, title: "New board" }).id)}>
            Board
          </Button>
        </div>
        <Menu
          label="Board options"
          icon={MoreHorizontal}
          items={[
            { label: "Open full page", icon: ExternalLink, onSelect: () => navigate(`/inspiration/${current.id}`) },
            {
              label: "Delete board",
              icon: Trash2,
              danger: true,
              onSelect: async () => {
                const n = pinsFor(data, current.id).length;
                if (await confirm({ title: `Delete “${current.title || "Board"}”?`, message: `${n} pin${n === 1 ? "" : "s"} will be deleted too. Move pins you want to keep first.`, confirmLabel: "Delete board", danger: true })) {
                  deleteBoard(current.id);
                  toast("Board deleted");
                }
              },
            },
          ]}
        />
      </div>
      <input className="board-title-input" value={current.title} placeholder="Board name" aria-label="Board name" onChange={(e) => updateBoard(current.id, { title: e.target.value })} />
      <BoardView boardId={current.id} />
    </Section>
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

function DetailsTab({ project }: { project: Project }) {
  const set = (patch: Partial<Project>) => updateProject(project.id, patch);
  const domainHref = safeHref(project.domain);
  return (
    <>
      <Section title="Domain and dates">
        <div className="grid-3">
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
        </div>
      </Section>
      <Section
        title="Operations record"
        actions={
          <Link to="/knowledge/module-10#104-keep-a-project-operations-record" className="link-quiet small inline-icon">
            <BookOpen size={12} strokeWidth={1.75} aria-hidden /> Why this matters
          </Link>
        }
      >
        <p className="field-hint">Write down how the project is built and run, so you don't have to remember it.</p>
        <div className="grid-2">
          {OPS_FIELDS.map((f) => (
            <Field key={f.key} label={f.label}>
              <Input value={project.ops[f.key]} onChange={(e) => set({ ops: { ...project.ops, [f.key]: e.target.value } })} />
            </Field>
          ))}
        </div>
      </Section>
    </>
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
