import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { CheckSquare, FileText, FolderKanban, Lightbulb, Search } from "lucide-react";
import { HANDBOOK, getChapter, type HandbookChapter, type HandbookSection } from "../content/handbook";
import { useAppData } from "../data/store";
import { createIdea, createProject, createResearch, createTask } from "../data/actions";
import { Button, Input } from "../components/ui";
import { MarkdownView } from "../components/Markdown";
import { Picker } from "../components/Picker";
import { useFeedback } from "../components/feedback";
import { cx } from "../lib/utils";

function sectionTitle(chapter: HandbookChapter, section: HandbookSection) {
  return section.heading || chapter.title;
}

function SectionBlock({ chapter, section, onLinkProject }: { chapter: HandbookChapter; section: HandbookSection; onLinkProject: (s: HandbookSection) => void }) {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const ref = `${chapter.slug}#${section.id}`;
  const title = sectionTitle(chapter, section);

  const saveNote = () => {
    const r = createResearch({ kind: "note", title, body: section.markdown, handbookRef: ref, tags: ["handbook"] });
    toast("Saved as note", { label: "Open", run: () => navigate(`/research/${r.id}`) });
  };
  const makeTask = () => {
    createTask({ title: `Apply: ${title}`, notes: `From the handbook: ${chapter.title} › ${title}` });
    toast("Task created", { label: "Open tasks", run: () => navigate("/tasks") });
  };
  const makeIdea = () => {
    const i = createIdea({ title: "", summary: `Inspired by: ${chapter.title} › ${title}` });
    navigate(`/ideas/${i.id}`);
  };

  return (
    <section className="kb-section" id={section.id}>
      {section.heading && (
        <div className="kb-section-head">
          <h2 className="kb-heading">{section.heading}</h2>
          <div className="kb-actions">
            <Button size="sm" variant="ghost" icon={FileText} onClick={saveNote} title="Save this section to Research as a note">
              Save as note
            </Button>
            <Button size="sm" variant="ghost" icon={CheckSquare} onClick={makeTask}>
              Task
            </Button>
            <Button size="sm" variant="ghost" icon={Lightbulb} onClick={makeIdea}>
              Idea
            </Button>
            <Button size="sm" variant="ghost" icon={FolderKanban} onClick={() => onLinkProject(section)}>
              Add to project
            </Button>
          </div>
        </div>
      )}
      <MarkdownView source={section.markdown} className="prose-reading" />
    </section>
  );
}

export function KnowledgePage() {
  const { slug } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const data = useAppData();
  const { toast } = useFeedback();
  const [q, setQ] = useState("");
  const [linking, setLinking] = useState<HandbookSection | null>(null);
  const chapter = getChapter(slug ?? "") ?? HANDBOOK[0];

  useEffect(() => {
    const hash = decodeURIComponent(location.hash.slice(1));
    if (hash) setTimeout(() => document.getElementById(hash)?.scrollIntoView({ block: "start" }), 30);
    else document.querySelector(".main")?.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

  const results = useMemo(() => {
    const terms = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return null;
    return HANDBOOK.flatMap((c) =>
      c.sections
        .filter((s) => terms.every((t) => s.text.toLowerCase().includes(t) || c.title.toLowerCase().includes(t)))
        .map((s) => ({ c, s })),
    );
  }, [q]);

  const projectOptions = useMemo(() => Object.values(data.projects).map((p) => ({ id: p.id, label: p.name || "Untitled project" })), [data.projects]);
  const idx = HANDBOOK.indexOf(chapter);

  /** Saves the section as a note linked to the project (works for new projects too). */
  const addToProject = (projectId: string) => {
    if (!linking) return;
    createResearch({
      kind: "note",
      title: sectionTitle(chapter, linking),
      body: linking.markdown,
      handbookRef: `${chapter.slug}#${linking.id}`,
      projectIds: [projectId],
      tags: ["handbook"],
    });
    setLinking(null);
    toast("Added to project as a note", { label: "Open project", run: () => navigate(`/projects/${projectId}?tab=work`) });
  };

  return (
    <div className="page page-wide kb">
      <aside className="kb-nav">
        <div className="kb-search">
          <Search size={14} strokeWidth={1.75} aria-hidden className="muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the handbook" aria-label="Search the handbook" />
        </div>
        <p className="kb-doc muted small">Micro-Tool Website Handbook</p>
        <nav aria-label="Handbook chapters">
          <ul className="kb-chapters">
            {HANDBOOK.map((c) => (
              <li key={c.slug}>
                <Link to={`/knowledge/${c.slug}`} className={cx("kb-chapter", c === chapter && !results && "kb-chapter-active")} onClick={() => setQ("")}>
                  {c.module ? <span className="kb-num">{c.module}</span> : <span className="kb-num" />}
                  <span>{c.shortTitle}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="kb-content">
        {results ? (
          <>
            <h1 className="page-title">Search: {q}</h1>
            <p className="muted small">
              {results.length} section{results.length === 1 ? "" : "s"}
            </p>
            {results.map(({ c, s }) => (
              <div key={c.slug + s.id} className="kb-result">
                <Link to={`/knowledge/${c.slug}#${s.id}`} onClick={() => setQ("")} className="kb-result-link">
                  <span className="muted small">{c.title}</span>
                  <span className="row-title">{sectionTitle(c, s)}</span>
                </Link>
                <p className="small muted">{s.text.slice(0, 220)}…</p>
              </div>
            ))}
          </>
        ) : (
          <>
            <header className="kb-head">
              <p className="muted small">{chapter.module ? `Module ${chapter.module}` : "Handbook"}</p>
              <h1 className="page-title">{chapter.shortTitle}</h1>
              {chapter.sections.length > 3 && (
                <ul className="kb-toc">
                  {chapter.sections
                    .filter((s) => s.heading)
                    .map((s) => (
                      <li key={s.id}>
                        <a href={`#${s.id}`} onClick={(e) => { e.preventDefault(); navigate(`/knowledge/${chapter.slug}#${s.id}`); }}>
                          {s.heading}
                        </a>
                      </li>
                    ))}
                </ul>
              )}
            </header>
            {chapter.sections.map((s) => (
              <SectionBlock key={s.id} chapter={chapter} section={s} onLinkProject={setLinking} />
            ))}
            <div className="kb-pager">
              {idx > 0 ? (
                <Link to={`/knowledge/${HANDBOOK[idx - 1].slug}`} className="btn btn-default">
                  ← {HANDBOOK[idx - 1].shortTitle}
                </Link>
              ) : (
                <span />
              )}
              {idx < HANDBOOK.length - 1 && (
                <Link to={`/knowledge/${HANDBOOK[idx + 1].slug}`} className="btn btn-default">
                  {HANDBOOK[idx + 1].shortTitle} →
                </Link>
              )}
            </div>
          </>
        )}
      </div>

      <Picker
        open={!!linking}
        title="Add this section to a project (type a name to create one)"
        options={projectOptions}
        selected={[]}
        onToggle={(projectId) => addToProject(projectId)}
        onCreate={(name) => addToProject(createProject({ name }).id)}
        createLabel="New project"
        onClose={() => setLinking(null)}
      />
    </div>
  );
}
