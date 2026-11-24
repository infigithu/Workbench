// App chrome: sidebar, topbar, global shortcuts, quick capture and command palette.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Hash, Menu, Plus, Search, Settings } from "lucide-react";
import { NAV } from "./nav";
import { useAppData, useSaveStatus } from "../data/store";
import { captureInbox } from "../data/actions";
import { INBOX_KINDS } from "../data/meta";
import type { InboxKind } from "../data/types";
import { tagCounts, filterTasks } from "../data/selectors";
import { cx } from "../lib/utils";
import { Button, Chip, isTyping } from "./ui";
import { Modal } from "./Modal";
import { TagInput } from "./TagInput";
import { useFeedback } from "./feedback";
import { CommandPalette } from "./CommandPalette";

interface ShellApi {
  openCapture: (preset?: { text?: string; kind?: InboxKind }) => void;
  openPalette: (query?: string) => void;
}

const ShellCtx = createContext<ShellApi | null>(null);
export function useShell(): ShellApi {
  const v = useContext(ShellCtx);
  if (!v) throw new Error("useShell must be used inside Shell");
  return v;
}



function SaveIndicator() {
  const { status, error } = useSaveStatus();
  const text = status === "saving" ? "Saving…" : status === "error" ? "Save failed" : status === "saved" ? "Saved" : "Saved locally";
  return (
    <span className={cx("save-status", status === "error" && "save-error", status === "saved" && "save-ok")} title={error || "Data is stored in this browser"} role="status">
      {text}
    </span>
  );
}

function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const data = useAppData();
  const { openCapture, openPalette } = useShell();
  const inboxCount = Object.keys(data.inbox).length;
  const todayCount = useMemo(() => filterTasks(Object.values(data.tasks), "today").length, [data.tasks]);
  const tags = useMemo(() => tagCounts(data).slice(0, 12), [data]);
  const [tagsOpen, setTagsOpen] = useState(true);
  const navigate = useNavigate();

  const counts: Record<string, number> = { "/inbox": inboxCount, "/tasks": todayCount };

  return (
    <aside className={cx("sidebar", open && "sidebar-open")}>
      <div className="brand">
        <span className="brand-mark" aria-hidden>
          W
        </span>
        <span className="brand-name">Workbench</span>
      </div>
      <div className="sidebar-actions">
        <Button variant="primary" icon={Plus} className="grow" onClick={() => openCapture()}>
          Capture
        </Button>
        <button type="button" className="icon-btn" aria-label="Search (⌘K)" title="Search (⌘K)" onClick={() => openPalette()}>
          <Search size={16} strokeWidth={1.75} />
        </button>
      </div>
      <nav className="nav" aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.to === "/"} className={({ isActive }) => cx("nav-item", isActive && "nav-active")} onClick={onNavigate}>
            <n.icon size={18} strokeWidth={1.75} aria-hidden />
            <span>{n.label}</span>
            {counts[n.to] ? <span className="nav-count">{counts[n.to]}</span> : null}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-group">
        <button type="button" className="sidebar-group-head" aria-expanded={tagsOpen} onClick={() => setTagsOpen((v) => !v)}>
          Tags
        </button>
        {tagsOpen && (
          <div className="sidebar-tags">
            {tags.length ? (
              tags.map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  className="tag-link"
                  onClick={() => {
                    navigate(`/search?q=${encodeURIComponent("#" + t.tag)}`);
                    onNavigate();
                  }}
                >
                  <Hash size={12} strokeWidth={1.75} aria-hidden />
                  {t.tag}
                  <span className="nav-count">{t.count}</span>
                </button>
              ))
            ) : (
              <p className="muted small">Tags you add appear here.</p>
            )}
          </div>
        )}
      </div>
      <div className="sidebar-foot">
        <NavLink to="/settings" className={({ isActive }) => cx("nav-item", isActive && "nav-active")} onClick={onNavigate}>
          <Settings size={18} strokeWidth={1.75} aria-hidden />
          <span>Settings</span>
        </NavLink>
        <SaveIndicator />
      </div>
    </aside>
  );
}

function CaptureModal({ open, preset, onClose }: { open: boolean; preset: { text?: string; kind?: InboxKind }; onClose: () => void }) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<InboxKind>("thought");
  const [tags, setTags] = useState<string[]>([]);
  const { toast } = useFeedback();

  useEffect(() => {
    if (open) {
      setText(preset.text ?? "");
      setKind(preset.kind ?? "thought");
      setTags([]);
    }
  }, [open, preset]);

  const save = () => {
    if (!text.trim()) return;
    captureInbox(text, kind, tags);
    toast("Captured to Inbox");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick capture"
      footer={
        <>
          <span className="muted small grow">⌘/Ctrl + Enter to save</span>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!text.trim()}>
            Save to Inbox
          </Button>
        </>
      }
    >
      <textarea
        className="input textarea capture-text"
        value={text}
        rows={4}
        placeholder="Type or paste anything: a thought, a link, a task…"
        aria-label="Capture text"
        data-autofocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            save();
          }
        }}
      />
      <div className="chips" role="group" aria-label="Type">
        {INBOX_KINDS.map((k) => (
          <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value)}>
            {k.label}
          </Chip>
        ))}
      </div>
      <TagInput value={tags} onChange={setTags} placeholder="Tags (optional)" />
    </Modal>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [captureOpen, setCaptureOpen] = useState(false);
  const [preset, setPreset] = useState<{ text?: string; kind?: InboxKind }>({});
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const gPressed = useRef(0);

  const openCapture = useCallback((p: { text?: string; kind?: InboxKind } = {}) => {
    setPreset(p);
    setCaptureOpen(true);
  }, []);
  const openPalette = useCallback((q = "") => {
    setPaletteQuery(q);
    setPaletteOpen(true);
  }, []);

  useEffect(() => setNavOpen(false), [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        setPaletteQuery("");
        return;
      }
      if (isTyping(e) || mod || e.altKey || document.querySelector(".overlay")) return;
      const k = e.key.toLowerCase();
      if (Date.now() - gPressed.current < 1200) {
        gPressed.current = 0;
        const target = NAV.find((n) => n.key === k) ?? (k === "s" ? { to: "/settings" } : null);
        if (target) {
          e.preventDefault();
          navigate(target.to);
        }
        return;
      }
      if (k === "g") gPressed.current = Date.now();
      else if (k === "c") {
        e.preventDefault();
        openCapture();
      } else if (k === "/") {
        e.preventDefault();
        openPalette();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navigate, openCapture, openPalette]);

  const api = useMemo(() => ({ openCapture, openPalette }), [openCapture, openPalette]);
  const current = NAV.find((n) => (n.to === "/" ? location.pathname === "/" : location.pathname.startsWith(n.to)));

  return (
    <ShellCtx.Provider value={api}>
      <div className="app">
        <Sidebar open={navOpen} onNavigate={() => setNavOpen(false)} />
        {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden />}
        <div className="main-col">
          <div className="topbar">
            <button type="button" className="icon-btn menu-btn" aria-label="Open menu" onClick={() => setNavOpen(true)}>
              <Menu size={18} strokeWidth={1.75} />
            </button>
            <span className="topbar-title">{current?.label ?? (location.pathname.startsWith("/settings") ? "Settings" : location.pathname.startsWith("/search") ? "Search" : "")}</span>
            <button type="button" className="search-trigger" onClick={() => openPalette()}>
              <Search size={14} strokeWidth={1.75} aria-hidden />
              <span>Search or jump to…</span>
              <kbd>⌘K</kbd>
            </button>
            <Button size="sm" icon={Plus} className="topbar-capture" onClick={() => openCapture()} aria-label="Quick capture">
              <span className="hide-sm">Capture</span>
            </Button>
          </div>
          <main className="main" id="main">
            {children}
          </main>
        </div>
      </div>
      <CaptureModal open={captureOpen} preset={preset} onClose={() => setCaptureOpen(false)} />
      <CommandPalette open={paletteOpen} initialQuery={paletteQuery} onClose={() => setPaletteOpen(false)} />
    </ShellCtx.Provider>
  );
}
