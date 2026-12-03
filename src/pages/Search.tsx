import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAppData } from "../data/store";
import { tagCounts } from "../data/selectors";
import { RESULT_LABEL, parseQuery, search, type ResultType } from "../lib/search";
import { Chip, EmptyState, Input, PageHeader } from "../components/ui";
import { timeAgo } from "../lib/utils";

const TYPES: ResultType[] = ["idea", "research", "project", "task", "checklist", "board", "journal", "inbox", "handbook"];

export function SearchPage() {
  const data = useAppData();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const results = useMemo(() => search(data, q, 200), [data, q]);
  const parsed = parseQuery(q);
  const tags = useMemo(() => tagCounts(data).slice(0, 20), [data]);

  const setQ = (v: string) => setParams(v ? { q: v } : {}, { replace: true });
  const toggleType = (t: ResultType) => {
    const without = q.replace(/\btype:\S+/g, "").trim();
    setQ(parsed.types.includes(t) ? without : `${without} type:${t}`.trim());
  };
  const toggleTag = (tag: string) => {
    const token = `#${tag}`;
    // Remove the exact token only (so "#ui" doesn't strip part of "#ui-design").
    const without = q
      .split(/\s+/)
      .filter((w) => w.toLowerCase() !== token)
      .join(" ");
    setQ(parsed.tags.includes(tag) ? without : `${q} ${token}`.trim());
  };

  const counts = TYPES.map((t) => ({ t, n: results.filter((r) => r.type === t).length }));

  return (
    <div className="page">
      <PageHeader title="Search" subtitle="Searches titles, content, worksheets, queries, competitors, links and the handbook." />
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…  Try #tag or type:idea" aria-label="Search" autoFocus className="search-big" />
      <div className="chips filter-bar" role="group" aria-label="Filter by type">
        {counts.map(({ t, n }) => (
          <Chip key={t} selected={parsed.types.includes(t)} onClick={() => toggleType(t)}>
            {RESULT_LABEL[t]} {q && <span className="muted">{n}</span>}
          </Chip>
        ))}
      </div>
      {tags.length > 0 && (
        <div className="chips filter-bar" role="group" aria-label="Filter by tag">
          {tags.filter(({ tag }) => !data.tagMeta[tag]?.hidden || parsed.tags.includes(tag)).map(({ tag }) => (
            <Chip key={tag} selected={parsed.tags.includes(tag)} onClick={() => toggleTag(tag)}>
              #{tag}
            </Chip>
          ))}
        </div>
      )}
      {!q.trim() ? (
        <EmptyState>Type to search everything you have saved.</EmptyState>
      ) : results.length ? (
        <ul className="rows">
          {results.map((r) => (
            <li key={r.type + r.id} className="row row-tall">
              <Link to={r.route} className="row-main row-stack">
                <span className="row-line">
                  <span className="row-title">{r.title}</span>
                  <span className="row-meta">{RESULT_LABEL[r.type]}</span>
                  {r.updatedAt && <span className="row-meta hide-sm">{timeAgo(r.updatedAt)}</span>}
                </span>
                {r.snippet && <span className="row-sub muted">{r.snippet}</span>}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState>No results for “{q}”.</EmptyState>
      )}
    </div>
  );
}
