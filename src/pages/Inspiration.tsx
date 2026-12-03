// Inspiration boards (moodboards): global boards and project boards, with a pin wall each.
import { useMemo, useState, type CSSProperties } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MoreHorizontal, Plus, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { createBoard, deleteBoard, updateBoard } from "../data/actions";
import { pinsFor } from "../data/selectors";
import type { Board, Pin } from "../data/types";
import { AutoTextarea, Button, Chip, EmptyState, Field, Menu, PageHeader, Select } from "../components/ui";
import { BoardView } from "../components/BoardView";
import { ProjectIcon } from "../components/Appearance";
import { useFeedback } from "../components/feedback";
import { DetailTop, MissingRecord, TitleInput, useTouchRecent } from "./shared";
import { isHexColor, videoEmbedSrc, youtubeId } from "../lib/media";
import { safeHref } from "../lib/utils";

/** Up to four visual pins become the board cover. */
function Cover({ pins }: { pins: Pin[] }) {
  const visual = pins
    .map((p): { key: string; style: CSSProperties } | null => {
      if (p.kind === "image" && safeHref(p.url)) return { key: p.id, style: { backgroundImage: `url("${safeHref(p.url).replace(/"/g, "%22")}")` } };
      if (p.kind === "video" && videoEmbedSrc(p.url) && youtubeId(p.url)) return { key: p.id, style: { backgroundImage: `url("https://i.ytimg.com/vi/${youtubeId(p.url)}/mqdefault.jpg")` } };
      if (p.kind === "color" && isHexColor(p.text)) return { key: p.id, style: { background: p.text } };
      return null;
    })
    .filter((x): x is { key: string; style: CSSProperties } => !!x)
    .slice(0, 4);
  if (!visual.length) return <span className="board-cover board-cover-empty">{pins.length ? `${pins.length} notes and links` : "Empty board"}</span>;
  return (
    <span className={`board-cover board-cover-${visual.length}`} aria-hidden>
      {visual.map((v) => (
        <span key={v.key} className="board-cover-cell" style={v.style} />
      ))}
    </span>
  );
}

export function InspirationPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const [scope, setScope] = useState<string>("all");
  const boards = useMemo(() => Object.values(data.boards).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [data.boards]);
  const projectIds = Array.from(new Set(boards.map((b) => b.projectId).filter((x): x is string => !!x && !!data.projects[x])));
  const shown = boards.filter((b) => scope === "all" || (scope === "global" ? !b.projectId : b.projectId === scope));

  const add = () => navigate(`/inspiration/${createBoard({ title: "New board" }).id}`);

  return (
    <div className="page page-wide">
      <PageHeader
        title="Inspiration"
        subtitle="Moodboards for anything: screenshots, videos, links, colours, notes and code. Keep them global or attach them to a project."
        actions={
          <Button variant="primary" icon={Plus} onClick={add}>
            New board
          </Button>
        }
      />
      {boards.length > 0 && (projectIds.length > 0 || boards.some((b) => !b.projectId)) && (
        <div className="chips filter-bar" role="group" aria-label="Show boards">
          <Chip selected={scope === "all"} onClick={() => setScope("all")}>
            All
          </Chip>
          <Chip selected={scope === "global"} onClick={() => setScope("global")}>
            Global
          </Chip>
          {projectIds.map((id) => (
            <Chip key={id} selected={scope === id} onClick={() => setScope(id)}>
              {data.projects[id].name || "Untitled project"}
            </Chip>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="board-cards">
          {shown.map((b) => {
            const pins = pinsFor(data, b.id);
            const project = b.projectId ? data.projects[b.projectId] : null;
            return (
              <li key={b.id}>
                <Link to={`/inspiration/${b.id}`} className="card board-card-link">
                  <Cover pins={pins} />
                  <span className="board-card-body">
                    <span className="row-title">{b.title || "Board"}</span>
                    <span className="small muted inline-icon">
                      {project ? (
                        <>
                          <ProjectIcon project={project} size="sm" />
                          {project.name || "Untitled project"}
                        </>
                      ) : (
                        "Global"
                      )}
                      {" · "}
                      {pins.length} pin{pins.length === 1 ? "" : "s"}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState action={<Button onClick={add}>Create a board</Button>}>{boards.length ? "No boards here." : "No boards yet. Start a moodboard for an idea, a style or a project."}</EmptyState>
      )}
    </div>
  );
}

export function BoardDetailPage() {
  const { id = "" } = useParams();
  const data = useAppData();
  const board = data.boards[id];
  useTouchRecent("boards", id, !!board);
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();
  if (!board) return <MissingRecord what="board" back="/inspiration" />;
  const set = (patch: Partial<Board>) => updateBoard(id, patch);
  const count = pinsFor(data, id).length;

  return (
    <div className="page page-wide">
      <DetailTop
        back="/inspiration"
        backLabel="Inspiration"
        updatedAt={board.updatedAt}
        actions={
          <Menu
            label="Board options"
            icon={MoreHorizontal}
            size="md"
            items={[
              {
                label: "Delete board",
                icon: Trash2,
                danger: true,
                onSelect: async () => {
                  if (await confirm({ title: "Delete this board?", message: `${count} pin${count === 1 ? "" : "s"} will be deleted too. Move pins you want to keep first.`, confirmLabel: "Delete board", danger: true })) {
                    deleteBoard(id);
                    toast("Board deleted");
                    navigate("/inspiration");
                  }
                },
              },
            ]}
          />
        }
      />
      <TitleInput value={board.title} onChange={(title) => set({ title })} placeholder="Board name" />
      <AutoTextarea className="subtitle-input" value={board.description} minRows={1} placeholder="What is this board for?" aria-label="Description" onChange={(e) => set({ description: e.target.value })} />
      <div className="props props-3">
        <Field label="Belongs to" hint="Move the whole board between a project and your global boards.">
          <Select value={board.projectId ?? ""} onChange={(e) => set({ projectId: e.target.value || null })}>
            <option value="">Global (no project)</option>
            {Object.values(data.projects).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name || "Untitled project"}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <BoardView boardId={id} />
    </div>
  );
}
