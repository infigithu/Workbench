// Inspiration board: a masonry wall of pins (images, videos, links, notes, colours, code).
// Pins are stored as links/text only; nothing is uploaded.
import { useMemo, useState } from "react";
import { ArrowRightLeft, Code2, Copy, ExternalLink, MoreHorizontal, Palette, Pencil, Plus, Trash2 } from "lucide-react";
import type { Pin, PinKind } from "../data/types";
import { useAppData } from "../data/store";
import { createPin, deletePin, movePin, restorePin, updatePin } from "../data/actions";
import { PIN_KINDS } from "../data/meta";
import { pinsFor } from "../data/selectors";
import { detectPinKind, isHexColor, videoEmbedSrc } from "../lib/media";
import { highlight } from "../lib/markdown";
import { cx, hostname, safeHref } from "../lib/utils";
import { AutoTextarea, Button, Chip, EmptyState, Input, Menu } from "./ui";
import { Modal } from "./Modal";
import { useFeedback } from "./feedback";

type Composer = "auto" | "color" | "code";

function PinComposer({ boardId }: { boardId: string }) {
  const [mode, setMode] = useState<Composer>("auto");
  const [value, setValue] = useState("");
  const [color, setColor] = useState("#4f46e5");
  const [code, setCode] = useState("");
  const [caption, setCaption] = useState("");
  const kind = mode === "auto" ? detectPinKind(value) : mode;
  const kindLabel = PIN_KINDS.find((k) => k.value === kind)?.label ?? "";

  const reset = () => {
    setValue("");
    setCode("");
    setCaption("");
  };

  const add = () => {
    if (mode === "color") createPin({ boardId, kind: "color", text: color, caption });
    else if (mode === "code") {
      if (!code.trim()) return;
      createPin({ boardId, kind: "code", text: code, caption });
    } else {
      const v = value.trim();
      if (!v) return;
      const k = detectPinKind(v);
      if (k === "note") createPin({ boardId, kind: "note", text: v, caption });
      else if (k === "color") createPin({ boardId, kind: "color", text: v, caption });
      else createPin({ boardId, kind: k, url: safeHref(v), caption });
    }
    reset();
  };

  return (
    <form
      className="pin-composer card"
      onSubmit={(e) => {
        e.preventDefault();
        add();
      }}
    >
      <div className="pin-composer-row">
        {mode === "auto" && (
          <AutoTextarea
            className="pin-composer-input"
            minRows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                add();
              }
            }}
            placeholder="Paste an image, video or link URL, or write a note…"
            aria-label="New pin"
          />
        )}
        {mode === "color" && (
          <div className="pin-color-row">
            <input type="color" value={color} onChange={(e) => setColor(e.target.value)} aria-label="Pick a colour" className="color-input" />
            <Input value={color} onChange={(e) => setColor(e.target.value)} aria-label="Hex colour" className="hex-input" />
          </div>
        )}
        {mode === "code" && <AutoTextarea className="code-input" minRows={3} value={code} onChange={(e) => setCode(e.target.value)} placeholder="Paste a snippet…" aria-label="Code" spellCheck={false} />}
      </div>
      <div className="pin-composer-row pin-composer-foot">
        <Input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption (optional)" aria-label="Caption" className="pin-caption-input" />
        <div className="segmented" role="radiogroup" aria-label="Pin type">
          <button type="button" role="radio" aria-checked={mode === "auto"} className={cx("seg", mode === "auto" && "seg-active")} onClick={() => setMode("auto")}>
            Link / note
          </button>
          <button type="button" role="radio" aria-checked={mode === "color"} className={cx("seg", mode === "color" && "seg-active")} onClick={() => setMode("color")}>
            <Palette size={14} strokeWidth={1.75} aria-hidden /> Colour
          </button>
          <button type="button" role="radio" aria-checked={mode === "code"} className={cx("seg", mode === "code" && "seg-active")} onClick={() => setMode("code")}>
            <Code2 size={14} strokeWidth={1.75} aria-hidden /> Code
          </button>
        </div>
        <Button type="submit" variant="primary" size="sm" icon={Plus} disabled={mode === "auto" ? !value.trim() : mode === "code" ? !code.trim() : !isHexColor(color)}>
          {mode === "auto" && value.trim() ? `Pin ${kindLabel.toLowerCase()}` : "Pin"}
        </Button>
      </div>
    </form>
  );
}

function PinMedia({ pin }: { pin: Pin }) {
  const [broken, setBroken] = useState(false);
  const href = safeHref(pin.url);
  if (pin.kind === "image") {
    if (broken || !href)
      return (
        <a className="pin-fallback" href={href || undefined} target="_blank" rel="noopener noreferrer">
          Image couldn't load · {hostname(href) || "invalid link"}
        </a>
      );
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="pin-img-link">
        <img src={href} alt={pin.caption || ""} loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
      </a>
    );
  }
  if (pin.kind === "video") {
    const src = videoEmbedSrc(pin.url);
    if (src)
      return (
        <div className="embed embed-video">
          <iframe src={src} title={pin.caption || "Video"} allowFullScreen loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups" />
        </div>
      );
    return href ? <video src={href} controls preload="metadata" className="pin-video" /> : null;
  }
  if (pin.kind === "link")
    return (
      <a className="pin-link" href={href || undefined} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={14} strokeWidth={1.75} aria-hidden />
        <span className="pin-link-host">{hostname(href) || pin.url}</span>
        <span className="pin-link-url">{pin.url}</span>
      </a>
    );
  if (pin.kind === "color")
    return (
      <div className="pin-swatch" style={{ background: isHexColor(pin.text) ? pin.text : "var(--surface-2)" }}>
        <span className="pin-swatch-hex">{pin.text}</span>
      </div>
    );
  if (pin.kind === "code") return <pre className="pin-code" dangerouslySetInnerHTML={{ __html: highlight(pin.text, "") }} />;
  return <p className="pin-note">{pin.text}</p>;
}

function PinCard({ pin, onMove }: { pin: Pin; onMove: (pin: Pin) => void }) {
  const { toast } = useFeedback();
  const [editing, setEditing] = useState(false);
  const href = safeHref(pin.url);

  return (
    <li className={cx("pin", `pin-${pin.kind}`)}>
      <PinMedia pin={pin} />
      {editing ? (
        <div className="pin-edit">
          {(pin.kind === "note" || pin.kind === "code") && (
            <AutoTextarea minRows={2} value={pin.text} onChange={(e) => updatePin(pin.id, { text: e.target.value })} aria-label="Text" />
          )}
          {(pin.kind === "image" || pin.kind === "video" || pin.kind === "link") && (
            <Input value={pin.url} onChange={(e) => updatePin(pin.id, { url: e.target.value })} aria-label="URL" />
          )}
          {pin.kind === "color" && <Input value={pin.text} onChange={(e) => updatePin(pin.id, { text: e.target.value })} aria-label="Hex colour" />}
          <Input value={pin.caption} onChange={(e) => updatePin(pin.id, { caption: e.target.value })} placeholder="Caption" aria-label="Caption" />
          <Button size="sm" onClick={() => setEditing(false)}>
            Done
          </Button>
        </div>
      ) : (
        <div className="pin-foot">
            <span className="pin-caption">{pin.caption}</span>
            <Menu
              label="Pin options"
              icon={MoreHorizontal}
              items={[
                { label: "Edit", icon: Pencil, onSelect: () => setEditing(true) },
                href ? { label: "Open link", icon: ExternalLink, onSelect: () => window.open(href, "_blank", "noopener,noreferrer") } : null,
                pin.kind === "code" || pin.kind === "color" || pin.kind === "note"
                  ? {
                      label: "Copy",
                      icon: Copy,
                      onSelect: () => navigator.clipboard?.writeText(pin.text).then(() => toast("Copied"), () => toast("Couldn't copy")),
                    }
                  : null,
                { label: "Move to board…", icon: ArrowRightLeft, onSelect: () => onMove(pin) },
                {
                  label: "Delete",
                  icon: Trash2,
                  danger: true,
                  onSelect: () => {
                    deletePin(pin.id);
                    toast("Pin deleted", { label: "Undo", run: () => restorePin(pin) });
                  },
                },
              ]}
            />
        </div>
      )}
    </li>
  );
}

/** Lets the user pick which board a pin moves to ("swap" between projects and global). */
export function MovePinModal({ pin, onClose }: { pin: Pin | null; onClose: () => void }) {
  const data = useAppData();
  const { toast } = useFeedback();
  const boards = Object.values(data.boards).sort((a, b) => (a.projectId ?? "").localeCompare(b.projectId ?? "") || a.title.localeCompare(b.title));
  return (
    <Modal open={!!pin} onClose={onClose} title="Move pin to…" footer={<Button onClick={onClose}>Cancel</Button>}>
      <ul className="picker-list">
        {boards.map((b) => {
          const project = b.projectId ? data.projects[b.projectId] : null;
          const current = pin?.boardId === b.id;
          return (
            <li key={b.id}>
              <button
                type="button"
                className={cx("picker-item", current && "picker-on")}
                disabled={current}
                onClick={() => {
                  if (!pin) return;
                  movePin(pin.id, b.id);
                  toast(`Moved to ${b.title || "board"}`);
                  onClose();
                }}
              >
                <span className="row-title">{b.title || "Board"}</span>
                <span className="row-meta">{project ? project.name || "Untitled project" : "Global"}</span>
                {current && <span className="row-meta">Current</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

export function BoardView({ boardId }: { boardId: string }) {
  const data = useAppData();
  const pins = useMemo(() => pinsFor(data, boardId), [data, boardId]);
  const [kind, setKind] = useState<PinKind | "all">("all");
  const [moving, setMoving] = useState<Pin | null>(null);
  const kinds = PIN_KINDS.filter((k) => pins.some((p) => p.kind === k.value));
  const shown = kind === "all" ? pins : pins.filter((p) => p.kind === kind);

  return (
    <div className="board-view">
      <PinComposer boardId={boardId} />
      {kinds.length > 1 && (
        <div className="chips filter-bar" role="group" aria-label="Filter pins">
          <Chip selected={kind === "all"} onClick={() => setKind("all")}>
            All <span className="muted">{pins.length}</span>
          </Chip>
          {kinds.map((k) => (
            <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </Chip>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="pins">
          {shown.map((p) => (
            <PinCard key={p.id} pin={p} onMove={setMoving} />
          ))}
        </ul>
      ) : (
        <EmptyState>Paste an image, video or link above to start this board.</EmptyState>
      )}
      <MovePinModal pin={moving} onClose={() => setMoving(null)} />
    </div>
  );
}
