import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useAppData } from "../data/store";
import { createIdea } from "../data/actions";
import { ARCHIVED_IDEA_STATUSES, IDEA_STATUSES, labelOf, toneOf } from "../data/meta";
import type { Idea } from "../data/types";
import { byUpdated, scoreTotal } from "../data/selectors";
import { Button, Chip, EmptyState, PageHeader, Status, Tabs } from "../components/ui";
import { timeAgo, cx } from "../lib/utils";

type View = "active" | "board" | "ranked" | "recent" | "archived" | "all";

const DECISION_LABEL = { build: "Build", research: "Research more", reject: "Reject" } as const;

function IdeaRow({ idea }: { idea: Idea }) {
  const s = scoreTotal(idea);
  return (
    <li className="row">
      <Link to={`/ideas/${idea.id}`} className="row-main idea-row">
        <span className="row-title">{idea.title || "Untitled idea"}</span>
        <Status tone={toneOf(IDEA_STATUSES, idea.status)}>{labelOf(IDEA_STATUSES, idea.status)}</Status>
        {idea.category && <span className="kind-tag hide-sm">{idea.category}</span>}
        <span className="score-mini" title={s.scored ? `Score ${s.total} of ${s.max}` : "Not scored yet"}>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${s.max ? (s.total / s.max) * 100 : 0}%` }} />
          </span>
          <span className="tabular small">{s.scored ? `${s.total}/${s.max}` : "—"}</span>
        </span>
        <span className="row-meta hide-sm">{idea.decision ? DECISION_LABEL[idea.decision] : ""}</span>
        <span className="row-meta hide-sm">{timeAgo(idea.updatedAt)}</span>
      </Link>
    </li>
  );
}

export function IdeasPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const [view, setView] = useState<View>("active");
  const [category, setCategory] = useState("");

  const all = useMemo(() => Object.values(data.ideas).sort(byUpdated), [data.ideas]);
  const categories = useMemo(() => Array.from(new Set(all.map((i) => i.category).filter(Boolean))), [all]);
  const filtered = category ? all.filter((i) => i.category === category) : all;

  const list = useMemo(() => {
    switch (view) {
      case "active":
        return filtered.filter((i) => !ARCHIVED_IDEA_STATUSES.includes(i.status));
      case "ranked":
        return filtered.filter((i) => !ARCHIVED_IDEA_STATUSES.includes(i.status)).sort((a, b) => scoreTotal(b).total - scoreTotal(a).total);
      case "recent":
        return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 30);
      case "archived":
        return filtered.filter((i) => ARCHIVED_IDEA_STATUSES.includes(i.status));
      default:
        return filtered;
    }
  }, [filtered, view]);

  const add = () => navigate(`/ideas/${createIdea().id}`);

  return (
    <div className="page page-wide">
      <PageHeader
        title="Ideas"
        subtitle="Develop ideas over time: explore, research, score, then decide to build, research more or reject."
        actions={
          <Button variant="primary" icon={Plus} onClick={add}>
            New idea
          </Button>
        }
      />
      <Tabs<View>
        value={view}
        onChange={setView}
        tabs={[
          { value: "active", label: "Active", count: all.filter((i) => !ARCHIVED_IDEA_STATUSES.includes(i.status)).length },
          { value: "board", label: "Board" },
          { value: "ranked", label: "Ranked by score" },
          { value: "recent", label: "Recently added" },
          { value: "archived", label: "Archived" },
          { value: "all", label: "All", count: all.length },
        ]}
      />
      {categories.length > 0 && (
        <div className="chips filter-bar" role="group" aria-label="Category">
          <Chip selected={!category} onClick={() => setCategory("")}>
            All categories
          </Chip>
          {categories.map((c) => (
            <Chip key={c} selected={category === c} onClick={() => setCategory(c)}>
              {c}
            </Chip>
          ))}
        </div>
      )}

      {!all.length ? (
        <EmptyState action={<Button onClick={add}>Add your first idea</Button>}>Capture rough ideas in the Inbox, or start one here.</EmptyState>
      ) : view === "board" ? (
        <div className="board">
          {IDEA_STATUSES.map((st) => {
            const col = filtered.filter((i) => i.status === st.value);
            return (
              <div key={st.value} className="board-col">
                <div className="board-head">
                  <Status tone={st.tone}>{st.label}</Status>
                  <span className="muted small">{col.length}</span>
                </div>
                <ul className="board-list">
                  {col.map((i) => {
                    const s = scoreTotal(i);
                    return (
                      <li key={i.id}>
                        <Link to={`/ideas/${i.id}`} className={cx("board-card")}>
                          <span>{i.title || "Untitled idea"}</span>
                          <span className="board-card-score">
                            <span className="bar-track">
                              <span className="bar-fill" style={{ width: `${s.max ? (s.total / s.max) * 100 : 0}%` }} />
                            </span>
                            <span className="muted small tabular">{s.scored ? `${s.total}/${s.max}` : "Not scored"}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      ) : list.length ? (
        <ul className="rows">
          {list.map((i) => (
            <IdeaRow key={i.id} idea={i} />
          ))}
        </ul>
      ) : (
        <EmptyState>No ideas in this view.</EmptyState>
      )}
    </div>
  );
}
