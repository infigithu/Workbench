import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BookOpen, ExternalLink, Pin, PinOff, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { createIdea, createProject, deleteResearch, linkResearch, updateResearch } from "../data/actions";
import { RESEARCH_KINDS } from "../data/meta";
import type { ResearchItem, ResearchKind } from "../data/types";
import { AutoTextarea, Button, Chip, Field, IconButton, Input, Section, Select } from "../components/ui";
import { MarkdownEditor } from "../components/Markdown";
import { TagInput } from "../components/TagInput";
import { Picker } from "../components/Picker";
import { useFeedback } from "../components/feedback";
import { resolveRef } from "../content/handbook";
import { templatesOf } from "../data/templates";
import { DetailTop, MissingRecord, TitleInput, useTouchRecent } from "./shared";
import { hostname, safeHref } from "../lib/utils";

export function ResearchDetailPage() {
  const { id = "" } = useParams();
  const data = useAppData();
  const item = data.research[id];
  useTouchRecent("research", id, !!item);
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();
  const [picker, setPicker] = useState<"ideas" | "projects" | null>(null);

  const ideaOptions = useMemo(() => Object.values(data.ideas).map((i) => ({ id: i.id, label: i.title || "Untitled idea" })), [data.ideas]);
  const projectOptions = useMemo(() => Object.values(data.projects).map((p) => ({ id: p.id, label: p.name || "Untitled project" })), [data.projects]);

  if (!item) return <MissingRecord what="entry" back="/research" />;
  const set = (patch: Partial<ResearchItem>) => updateResearch(id, patch);
  const href = safeHref(item.url);
  const ref = item.handbookRef ? resolveRef(item.handbookRef) : null;
  const ideas = item.ideaIds.map((i) => data.ideas[i]).filter(Boolean);
  const projects = item.projectIds.map((p) => data.projects[p]).filter(Boolean);

  const remove = async () => {
    const ok = await confirm({ title: "Delete this entry?", message: "It will be removed from any linked ideas and projects.", confirmLabel: "Delete", danger: true });
    if (!ok) return;
    deleteResearch(id);
    toast("Entry deleted");
    navigate("/research");
  };

  return (
    <div className="page">
      <DetailTop
        back="/research"
        backLabel="Research"
        updatedAt={item.updatedAt}
        actions={
          <>
            <IconButton icon={item.pinned ? PinOff : Pin} label={item.pinned ? "Unpin" : "Pin to top"} onClick={() => set({ pinned: !item.pinned })} />
            <IconButton icon={Trash2} label="Delete entry" onClick={remove} />
          </>
        }
      />
      <TitleInput value={item.title} onChange={(title) => set({ title })} placeholder={item.url ? hostname(item.url) || "Title" : "Title"} />

      <div className="props">
        <Field label="Type">
          <Select value={item.kind} onChange={(e) => set({ kind: e.target.value as ResearchKind })}>
            {RESEARCH_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Source URL" wide>
          <div className="input-with-action">
            <Input value={item.url} onChange={(e) => set({ url: e.target.value })} placeholder="https://…" />
            {href && (
              <a className="btn btn-default btn-sm" href={href} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} strokeWidth={1.75} aria-hidden /> Open
              </a>
            )}
          </div>
        </Field>
        <Field label="Source name">
          <Input value={item.sourceName} onChange={(e) => set({ sourceName: e.target.value })} placeholder={href ? hostname(href) : "Site, author, book…"} />
        </Field>
        <Field label="Published">
          <Input type="date" value={item.publishedAt} onChange={(e) => set({ publishedAt: e.target.value })} />
        </Field>
        <Field label="Collected">
          <span className="prop-static">{new Date(item.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</span>
        </Field>
        <Field label="Tags" wide>
          <TagInput value={item.tags} onChange={(tags) => set({ tags })} />
        </Field>
      </div>
      {href && (
        <p className="field-hint">Workbench stores the link but doesn't fetch or analyse the page. Your notes below are the record.</p>
      )}
      {ref && (
        <p className="small">
          <Link to={`/knowledge/${ref.chapter.slug}${ref.section ? `#${ref.section.id}` : ""}`} className="inline-icon link-quiet">
            <BookOpen size={12} strokeWidth={1.75} aria-hidden /> From the handbook: {ref.chapter.title}
            {ref.section?.heading ? ` › ${ref.section.heading}` : ""}
          </Link>
        </p>
      )}

      <Section title="Key takeaways">
        <AutoTextarea value={item.takeaways} minRows={2} placeholder="The 2–5 things worth remembering." aria-label="Key takeaways" onChange={(e) => set({ takeaways: e.target.value })} />
      </Section>

      {!item.body.trim() && (
        <div className="template-strip">
          <span className="muted small">Start from a template</span>
          <div className="chips">
            {templatesOf(data.templates, "research").map((t) => (
              <button key={t.id} type="button" className="chip" title={t.description} onClick={() => set({ body: t.body, kind: t.id === "builtin:competitor" ? "competitor" : item.kind })}>
                {t.title}
              </button>
            ))}
          </div>
        </div>
      )}
      <Section>
        <MarkdownEditor label="Findings & content" value={item.body} onChange={(body) => set({ body })} preferRead placeholder="Quotes, findings, data, your summary. Markdown supported." />
      </Section>

      <Section title="My observations">
        <AutoTextarea value={item.observations} minRows={2} placeholder="What do you think? How does it change your plans?" aria-label="Observations" onChange={(e) => set({ observations: e.target.value })} />
      </Section>

      <Section title="Connected to">
        <div className="connect-grid">
          <div>
            <div className="field-label">Ideas</div>
            <div className="chips">
              {ideas.map((i) => (
                <Chip key={i.id} onRemove={() => linkResearch(id, { ideaId: i.id }, false)}>
                  <Link to={`/ideas/${i.id}`} className="link-quiet">
                    {i.title || "Untitled idea"}
                  </Link>
                </Chip>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setPicker("ideas")}>
                + Link idea
              </Button>
            </div>
          </div>
          <div>
            <div className="field-label">Projects</div>
            <div className="chips">
              {projects.map((p) => (
                <Chip key={p.id} onRemove={() => linkResearch(id, { projectId: p.id }, false)}>
                  <Link to={`/projects/${p.id}`} className="link-quiet">
                    {p.name || "Untitled project"}
                  </Link>
                </Chip>
              ))}
              <Button size="sm" variant="ghost" onClick={() => setPicker("projects")}>
                + Link project
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Picker
        open={picker === "ideas"}
        title="Link to ideas"
        options={ideaOptions}
        selected={item.ideaIds}
        onToggle={(ideaId, on) => linkResearch(id, { ideaId }, on)}
        onClose={() => setPicker(null)}
        onCreate={(name) => linkResearch(id, { ideaId: createIdea({ title: name }).id }, true)}
        createLabel="New idea"
      />
      <Picker
        open={picker === "projects"}
        title="Link to projects"
        options={projectOptions}
        selected={item.projectIds}
        onToggle={(projectId, on) => linkResearch(id, { projectId }, on)}
        onClose={() => setPicker(null)}
        onCreate={(name) => linkResearch(id, { projectId: createProject({ name }).id }, true)}
        createLabel="New project"
      />
    </div>
  );
}
