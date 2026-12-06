import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ExternalLink, Pin, Plus } from "lucide-react";
import { useAppData } from "../data/store";
import { createResearch } from "../data/actions";
import { RESEARCH_KINDS, labelOf } from "../data/meta";
import type { ResearchKind } from "../data/types";
import { byUpdated } from "../data/selectors";
import { Button, Chip, EmptyState, Input, PageHeader } from "../components/ui";
import { TemplatePicker } from "../components/TemplatePicker";
import { excerpt, hostname, isUrl, safeHref, stripEmbeddedImages, timeAgo } from "../lib/utils";

export function ResearchPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const [kind, setKind] = useState<ResearchKind | "all">("all");
  const [tag, setTag] = useState("");
  const [filter, setFilter] = useState("");
  const [quick, setQuick] = useState("");
  const [picking, setPicking] = useState(false);

  const all = useMemo(() => Object.values(data.research).sort((a, b) => Number(b.pinned) - Number(a.pinned) || byUpdated(a, b)), [data.research]);
  const tags = useMemo(() => Array.from(new Set(all.flatMap((r) => r.tags))).sort(), [all]);
  const list = all.filter((r) => {
    if (kind !== "all" && r.kind !== kind) return false;
    if (tag && !r.tags.includes(tag)) return false;
    if (filter) {
      const f = filter.toLowerCase();
      return [r.title, r.url, r.sourceName, stripEmbeddedImages(r.body), r.takeaways].some((x) => x.toLowerCase().includes(f));
    }
    return true;
  });

  /** Paste a URL or type a title, press Enter: creates an entry and opens it. */
  const quickAdd = () => {
    const v = quick.trim();
    if (!v) return;
    const url = isUrl(v) ? v : "";
    const r = createResearch({
      title: url ? "" : v,
      url,
      sourceName: url ? hostname(url) : "",
      kind: kind === "all" ? (url ? "resource" : "research") : kind,
    });
    setQuick("");
    navigate(`/research/${r.id}`);
  };

  return (
    <div className="page page-wide">
      <PageHeader
        title="Research"
        subtitle="Your library: findings, sources, competitors, notes and useful resources, linked to ideas and projects."
        actions={
          <Button variant="primary" icon={Plus} onClick={() => setPicking(true)}>
            New entry
          </Button>
        }
      />

      <TemplatePicker
        open={picking}
        kind="research"
        title="New research entry"
        onClose={() => setPicking(false)}
        onPick={(t) => navigate(`/research/${createResearch({ kind: kind === "all" ? (t?.id === "builtin:competitor" ? "competitor" : "research") : kind, body: t?.body ?? "" }).id}`)}
      />
      <form
        className="quick-add"
        onSubmit={(e) => {
          e.preventDefault();
          quickAdd();
        }}
      >
        <Plus size={16} strokeWidth={1.75} aria-hidden className="muted" />
        <input className="quick-add-input" value={quick} onChange={(e) => setQuick(e.target.value)} placeholder="Paste a URL or type a title, then press Enter" aria-label="Quick add research" />
        <Button type="submit" size="sm" disabled={!quick.trim()}>
          Add
        </Button>
      </form>

      <div className="filter-row">
        <div className="chips" role="group" aria-label="Type">
          <Chip selected={kind === "all"} onClick={() => setKind("all")}>
            All <span className="muted">{all.length}</span>
          </Chip>
          {RESEARCH_KINDS.map((k) => {
            const n = all.filter((r) => r.kind === k.value).length;
            return (
              <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value)}>
                {k.label} {n > 0 && <span className="muted">{n}</span>}
              </Chip>
            );
          })}
        </div>
        <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter…" aria-label="Filter research" className="filter-input" />
      </div>
      {tags.length > 0 && (
        <div className="chips filter-bar" role="group" aria-label="Tag">
          {tags.map((t) => (
            <Chip key={t} selected={tag === t} onClick={() => setTag(tag === t ? "" : t)}>
              #{t}
            </Chip>
          ))}
        </div>
      )}

      {list.length ? (
        <ul className="rows research-list">
          {list.map((r) => {
            const href = safeHref(r.url);
            const ideaCount = r.ideaIds.filter((i) => data.ideas[i]).length;
            const projCount = r.projectIds.filter((p) => data.projects[p]).length;
            return (
              <li key={r.id} className="row row-tall">
                <Link to={`/research/${r.id}`} className="row-main row-stack">
                  <span className="row-line">
                    {r.pinned && <Pin size={12} strokeWidth={1.75} aria-label="Pinned" />}
                    <span className="row-title">{r.title || r.url || "Untitled"}</span>
                    <span className="row-meta">{labelOf(RESEARCH_KINDS, r.kind)}</span>
                  </span>
                  <span className="row-sub">
                    {excerpt(r.takeaways || r.body, 150) || <span className="muted">No notes yet</span>}
                  </span>
                  <span className="row-sub muted small">
                    {[r.sourceName || hostname(r.url), ideaCount ? `${ideaCount} idea${ideaCount > 1 ? "s" : ""}` : "", projCount ? `${projCount} project${projCount > 1 ? "s" : ""}` : "", timeAgo(r.updatedAt)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
                {href && (
                  <a className="icon-btn" href={href} target="_blank" rel="noopener noreferrer" aria-label="Open source" title="Open source">
                    <ExternalLink size={14} strokeWidth={1.75} />
                  </a>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{all.length ? "Nothing matches these filters." : "Paste a link above to save your first source."}</EmptyState>
      )}
    </div>
  );
}
