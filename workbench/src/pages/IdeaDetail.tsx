import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, FolderKanban, Link2, Plus, Rocket, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { createResearch, deleteIdea, linkResearch, promoteIdeaToProject, setIdeaStatus, updateIdea } from "../data/actions";
import { IDEA_CATEGORIES, IDEA_STATUSES, SCORE_FACTORS, WORKSHEET_FIELDS, RESEARCH_KINDS, labelOf } from "../data/meta";
import type { CompetitorRow, Decision, Idea, IdeaStatus, QueryRow, SearchIntent } from "../data/types";
import { researchForIdea, scoreTotal, tasksFor } from "../data/selectors";
import { AutoTextarea, Button, Chip, EmptyState, Field, IconButton, Input, Section, Select, Tabs } from "../components/ui";
import { MarkdownEditor } from "../components/Markdown";
import { TagInput } from "../components/TagInput";
import { LinkList } from "../components/LinkList";
import { Picker } from "../components/Picker";
import { TaskRow, QuickAddTask } from "../components/TaskRow";
import { useFeedback } from "../components/feedback";
import { DetailTop, MissingRecord, TitleInput, useTouchRecent } from "./shared";
import { cx, hostname, safeHref, uid } from "../lib/utils";

type Tab = "overview" | "validate" | "market" | "related";

export function IdeaDetailPage() {
  const { id = "" } = useParams();
  const data = useAppData();
  const idea = data.ideas[id];
  useTouchRecent("ideas", id, !!idea);
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();

  if (!idea) return <MissingRecord what="idea" back="/ideas" />;
  const set = (patch: Partial<Idea>) => updateIdea(id, patch);
  const research = researchForIdea(data, id);
  const tasks = tasksFor(data, { ideaId: id });
  const score = scoreTotal(idea);

  const remove = async () => {
    const ok = await confirm({
      title: "Delete this idea?",
      message: "Linked research and tasks are kept but unlinked. This can't be undone.",
      confirmLabel: "Delete idea",
      danger: true,
    });
    if (!ok) return;
    deleteIdea(id);
    toast("Idea deleted");
    navigate("/ideas");
  };

  const promote = () => {
    const p = promoteIdeaToProject(id);
    if (p) navigate(`/projects/${p.id}`);
  };

  return (
    <div className="page">
      <DetailTop
        back="/ideas"
        backLabel="Ideas"
        updatedAt={idea.updatedAt}
        actions={<IconButton icon={Trash2} label="Delete idea" onClick={remove} />}
      />
      <TitleInput value={idea.title} onChange={(title) => set({ title })} placeholder="Name this idea" />
      <AutoTextarea
        className="subtitle-input"
        value={idea.summary}
        minRows={1}
        placeholder="One or two lines: what is it?"
        aria-label="Summary"
        onChange={(e) => set({ summary: e.target.value })}
      />

      <div className="props">
        <Field label="Status">
          <Select value={idea.status} onChange={(e) => setIdeaStatus(id, e.target.value as IdeaStatus)}>
            {IDEA_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Input list="idea-categories" value={idea.category} onChange={(e) => set({ category: e.target.value })} placeholder="e.g. Micro-tool" />
          <datalist id="idea-categories">
            {IDEA_CATEGORIES.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Score">
          <button type="button" className="score-pill" onClick={() => setTab("validate")}>
            {score.scored ? `${score.total} / ${score.max}` : "Not scored"}
            <span className="muted small">{score.scored ? ` · ${score.scored}/7 factors` : ""}</span>
          </button>
        </Field>
        <Field label="Project">
          {idea.projectId && data.projects[idea.projectId] ? (
            <Link to={`/projects/${idea.projectId}`} className="prop-link">
              <FolderKanban size={14} strokeWidth={1.75} aria-hidden /> {data.projects[idea.projectId].name || "Untitled project"}
            </Link>
          ) : (
            <Button size="sm" icon={Rocket} onClick={promote}>
              Start project
            </Button>
          )}
        </Field>
        <Field label="Tags" wide>
          <TagInput value={idea.tags} onChange={(tags) => set({ tags })} />
        </Field>
      </div>

      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "validate", label: "Validate" },
          { value: "market", label: "Queries & competitors", count: idea.queries.length + idea.competitors.length || undefined },
          { value: "related", label: "Research & tasks", count: research.length + tasks.length || undefined },
        ]}
      />

      {tab === "overview" && (
        <>
          <Section title="Opportunity statement">
            <AutoTextarea
              value={idea.opportunity}
              minRows={2}
              placeholder="For [audience], this tool helps them [complete task] by [specific advantage], unlike [current alternative or limitation]."
              aria-label="Opportunity statement"
              onChange={(e) => set({ opportunity: e.target.value })}
            />
            <p className="field-hint">If you can't describe the user, task and advantage clearly, keep researching.</p>
          </Section>
          <Section>
            <MarkdownEditor label="Notes & thinking" value={idea.body} onChange={(body) => set({ body })} preferRead placeholder="Brainstorm freely. Markdown supported." />
          </Section>
          <Section title="Links & references">
            <LinkList value={idea.links} onChange={(links) => set({ links })} />
          </Section>
        </>
      )}

      {tab === "validate" && <ValidateTab idea={idea} onPromote={promote} />}
      {tab === "market" && <MarketTab idea={idea} />}
      {tab === "related" && (
        <RelatedTab
          ideaId={id}
          onNewResearch={(kind) => {
            const r = createResearch({ kind, ideaIds: [id], projectIds: idea.projectId ? [idea.projectId] : [], tags: idea.tags });
            navigate(`/research/${r.id}`);
          }}
        />
      )}
    </div>
  );
}

function ValidateTab({ idea, onPromote }: { idea: Idea; onPromote: () => void }) {
  const score = scoreTotal(idea);
  const set = (patch: Partial<Idea>) => updateIdea(idea.id, patch);
  const gateDone = idea.gate.task && idea.gate.audience && idea.gate.reason;
  const decisions: { value: Exclude<Decision, null>; label: string }[] = [
    { value: "build", label: "Build" },
    { value: "research", label: "Research more" },
    { value: "reject", label: "Reject" },
  ];

  return (
    <>
      <Section
        title="Opportunity score"
        actions={
          <Link to="/knowledge/module-1#17-evaluate-the-opportunity" className="link-quiet small inline-icon">
            <BookOpen size={12} strokeWidth={1.75} aria-hidden /> How to score
          </Link>
        }
      >
        <div className="score-table">
          {SCORE_FACTORS.map((f) => {
            const v = idea.scores[f.key];
            return (
              <div key={f.key} className="score-row">
                <div className="score-label">
                  <span>{f.label}</span>
                  <span className="muted small">
                    1 = {f.low} · 5 = {f.high}
                  </span>
                </div>
                <div className="score-buttons" role="radiogroup" aria-label={f.label}>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={v === n}
                      className={cx("score-btn", v === n && "score-btn-on")}
                      onClick={() => set({ scores: { ...idea.scores, [f.key]: v === n ? null : n } })}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
          <div className="score-total">
            <span>Total</span>
            <strong>
              {score.total} / {score.max}
            </strong>
            <span className="muted small">{score.scored < 7 ? `${7 - score.scored} factor${7 - score.scored === 1 ? "" : "s"} not scored` : "A prioritisation aid, not a prediction."}</span>
          </div>
        </div>
      </Section>

      <Section title="Research worksheet">
        <div className="worksheet">
          {WORKSHEET_FIELDS.map((f) => (
            <Field key={f.key} label={f.label} hint={f.hint}>
              <AutoTextarea minRows={1} value={idea.worksheet[f.key]} onChange={(e) => set({ worksheet: { ...idea.worksheet, [f.key]: e.target.value } })} />
            </Field>
          ))}
        </div>
      </Section>

      <Section title="Decision gate">
        <ul className="checklist">
          {(
            [
              ["task", "I can identify a real user task."],
              ["audience", "I have a plausible way to reach the audience."],
              ["reason", "I have a specific reason this tool should exist."],
            ] as const
          ).map(([key, label]) => (
            <li key={key}>
              <label className="check-row">
                <input type="checkbox" className="checkbox" checked={idea.gate[key]} onChange={(e) => set({ gate: { ...idea.gate, [key]: e.target.checked } })} />
                <span>{label}</span>
              </label>
            </li>
          ))}
        </ul>
        <div className="decision">
          <span className="field-label">Decision</span>
          <div className="chips">
            {decisions.map((d) => (
              <Chip key={d.value} selected={idea.decision === d.value} onClick={() => set({ decision: idea.decision === d.value ? null : d.value })}>
                {d.label}
              </Chip>
            ))}
          </div>
          {idea.decision === "build" && !idea.projectId && (
            <div className="callout">
              <span>{gateDone ? "All three gate checks pass." : "Some gate checks are still open; consider them before building."}</span>
              <Button variant="primary" icon={Rocket} onClick={onPromote}>
                Start project from this idea
              </Button>
            </div>
          )}
          {idea.decision === "reject" && idea.status !== "rejected" && (
            <div className="callout">
              <span>Mark the idea as Rejected so it moves to the archive?</span>
              <Button onClick={() => setIdeaStatus(idea.id, "rejected")}>Mark rejected</Button>
            </div>
          )}
        </div>
      </Section>
    </>
  );
}

function MarketTab({ idea }: { idea: Idea }) {
  const set = (patch: Partial<Idea>) => updateIdea(idea.id, patch);
  const setQuery = (qid: string, patch: Partial<QueryRow>) => set({ queries: idea.queries.map((q) => (q.id === qid ? { ...q, ...patch } : q)) });
  const setComp = (cid: string, patch: Partial<CompetitorRow>) =>
    set({ competitors: idea.competitors.map((c) => (c.id === cid ? { ...c, ...patch } : c)) });

  return (
    <>
      <Section
        title="Search queries"
        actions={
          <Button size="sm" icon={Plus} onClick={() => set({ queries: [...idea.queries, { id: uid(), query: "", intent: "", volume: "", difficulty: "", notes: "" }] })}>
            Add query
          </Button>
        }
      >
        <p className="field-hint">Primary, secondary, long-tail and question queries. Volumes and difficulty are estimates, not facts.</p>
        {idea.queries.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Query</th>
                  <th>Intent</th>
                  <th>Volume</th>
                  <th>Difficulty</th>
                  <th>Notes</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {idea.queries.map((q) => (
                  <tr key={q.id}>
                    <td>
                      <Input value={q.query} onChange={(e) => setQuery(q.id, { query: e.target.value })} aria-label="Query" placeholder="percentage calculator" />
                    </td>
                    <td>
                      <Select value={q.intent} onChange={(e) => setQuery(q.id, { intent: e.target.value as SearchIntent })} aria-label="Intent">
                        <option value="">—</option>
                        <option value="action">Action</option>
                        <option value="info">Information</option>
                        <option value="mixed">Mixed</option>
                      </Select>
                    </td>
                    <td>
                      <Input value={q.volume} onChange={(e) => setQuery(q.id, { volume: e.target.value })} aria-label="Volume" placeholder="~1k" />
                    </td>
                    <td>
                      <Input value={q.difficulty} onChange={(e) => setQuery(q.id, { difficulty: e.target.value })} aria-label="Difficulty" />
                    </td>
                    <td>
                      <Input value={q.notes} onChange={(e) => setQuery(q.id, { notes: e.target.value })} aria-label="Notes" placeholder="SERP: widget, AI overview…" />
                    </td>
                    <td>
                      <IconButton icon={Trash2} label="Remove query" size="sm" onClick={() => set({ queries: idea.queries.filter((x) => x.id !== q.id) })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted small pad-y">No queries yet.</p>
        )}
      </Section>

      <Section
        title="Competitors"
        actions={
          <Button size="sm" icon={Plus} onClick={() => set({ competitors: [...idea.competitors, { id: uid(), name: "", url: "", strengths: "", weaknesses: "" }] })}>
            Add competitor
          </Button>
        }
      >
        <p className="field-hint">Look for a specific weakness that matters to users and that you can genuinely fix.</p>
        {idea.competitors.length ? (
          <ul className="competitors">
            {idea.competitors.map((c) => {
              const href = safeHref(c.url);
              return (
                <li key={c.id} className="competitor">
                  <div className="grid-2">
                    <Field label="Name">
                      <Input value={c.name} onChange={(e) => setComp(c.id, { name: e.target.value })} />
                    </Field>
                    <Field label="URL">
                      <div className="input-with-action">
                        <Input value={c.url} onChange={(e) => setComp(c.id, { url: e.target.value })} placeholder="https://…" />
                        {href && (
                          <a className="icon-btn" href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${hostname(href)}`} title="Open">
                            <Link2 size={14} strokeWidth={1.75} />
                          </a>
                        )}
                      </div>
                    </Field>
                    <Field label="Does well">
                      <AutoTextarea minRows={2} value={c.strengths} onChange={(e) => setComp(c.id, { strengths: e.target.value })} />
                    </Field>
                    <Field label="Weakness I can fix">
                      <AutoTextarea minRows={2} value={c.weaknesses} onChange={(e) => setComp(c.id, { weaknesses: e.target.value })} />
                    </Field>
                  </div>
                  <div className="row-actions">
                    <span className="grow" />
                    <Button size="sm" variant="ghost" icon={Trash2} onClick={() => set({ competitors: idea.competitors.filter((x) => x.id !== c.id) })}>
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small pad-y">No competitors recorded.</p>
        )}
      </Section>
    </>
  );
}

function RelatedTab({ ideaId, onNewResearch }: { ideaId: string; onNewResearch: (kind: "research" | "note" | "resource") => void }) {
  const data = useAppData();
  const idea = data.ideas[ideaId];
  const [picking, setPicking] = useState(false);
  const research = researchForIdea(data, ideaId);
  const tasks = tasksFor(data, { ideaId });
  const options = useMemo(
    () => Object.values(data.research).map((r) => ({ id: r.id, label: r.title || r.url || "Untitled", meta: labelOf(RESEARCH_KINDS, r.kind) })),
    [data.research],
  );

  return (
    <>
      <Section
        title="Linked research"
        actions={
          <>
            <Button size="sm" onClick={() => setPicking(true)}>
              Link existing
            </Button>
            <Button size="sm" icon={Plus} onClick={() => onNewResearch("research")}>
              New research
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
                <IconButton icon={Trash2} label="Unlink" size="sm" onClick={() => linkResearch(r.id, { ideaId }, false)} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState>No research linked yet. Evidence for your decision belongs here.</EmptyState>
        )}
      </Section>
      <Section title="Tasks">
        {tasks.length > 0 && (
          <ul className="rows tasks">
            {tasks.map((t) => (
              <TaskRow key={t.id} task={t} />
            ))}
          </ul>
        )}
        <QuickAddTask ideaId={ideaId} projectId={idea?.projectId ?? null} />
      </Section>
      <Picker
        open={picking}
        title="Link research"
        options={options}
        selected={research.map((r) => r.id)}
        onToggle={(rid, on) => linkResearch(rid, { ideaId }, on)}
        onClose={() => setPicking(false)}
      />
    </>
  );
}
