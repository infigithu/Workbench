// App chrome: sidebar, topbar, global shortcuts, quick capture and command palette.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Menu, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, SlidersHorizontal } from "lucide-react";
import { INBOX_KIND_ICON } from "./icons";
import { NAV } from "./nav";
import { colorVar } from "../data/meta";
import { TagManager } from "./TagManager";
import { useAppData, useSaveStatus } from "../data/store";
import { captureInbox } from "../data/actions";
import { INBOX_KINDS } from "../data/meta";
import type { InboxKind } from "../data/types";
import { tagCounts, filterTasks } from "../data/selectors";
import { cx, isUrl } from "../lib/utils";
import { Button, Chip, IconButton, isTyping } from "./ui";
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

const TAGS_OPEN_KEY = "workbench:ui:tags-open";
const COLLAPSED_KEY = "workbench:ui:sidebar-collapsed";
const MOBILE_QUERY = "(max-width: 860px)";


function Sidebar({ open, collapsed, onNavigate }: { open: boolean; collapsed: boolean; onNavigate: () => void }) {
  const data = useAppData();
  const inboxCount = Object.keys(data.inbox).length;
  const todayCount = useMemo(() => filterTasks(Object.values(data.tasks), "today").length, [data.tasks]);
  const allTags = useMemo(() => tagCounts(data), [data]);
  const tags = allTags.filter((t) => !data.tagMeta[t.tag]?.hidden);
  const hiddenCount = allTags.length - tags.length;
  const [tagsOpen, setTagsOpen] = useState(() => localStorage.getItem(TAGS_OPEN_KEY) !== "0");
  const [showAllTags, setShowAllTags] = useState(false);
  const [managing, setManaging] = useState(false);
  const navigate = useNavigate();

  const counts: Record<string, number> = { "/inbox": inboxCount, "/tasks": todayCount };
  const groups = ["", "Build", "Write"] as const;
  const toggleTags = () => {
    setTagsOpen((v) => {
      localStorage.setItem(TAGS_OPEN_KEY, v ? "0" : "1");
      return !v;
    });
  };
  const visibleTags = showAllTags ? tags : tags.slice(0, 10);

  return (
    <aside className={cx("sidebar", open && "sidebar-open", collapsed && "sidebar-collapsed")} aria-label="Sidebar">
      <Link to="/" className="brand" title={collapsed ? "Workbench — Dashboard" : undefined} aria-label="Workbench Dashboard" onClick={onNavigate}>
        <span className="brand-mark" aria-hidden>
          W
        </span>
        <span className="brand-name nav-label">Workbench</span>
      </Link>
      <nav className="nav" aria-label="Main">
        {groups.map((g) => (
          <div key={g || "top"} className="nav-group">
            {g && <div className="nav-group-title">{g}</div>}
            {NAV.filter((n) => n.group === g).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) => cx("nav-item", isActive && "nav-active")}
                title={collapsed ? n.label : undefined}
                onClick={onNavigate}
              >
                <span className="nav-icon">
                  <n.icon size={17} strokeWidth={1.9} aria-hidden />
                </span>
                <span className="nav-label">{n.label}</span>
                {counts[n.to] ? <span className="nav-count">{counts[n.to]}</span> : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-group">
        <div className="sidebar-group-row">
          <button type="button" className="sidebar-group-head" aria-expanded={tagsOpen} onClick={toggleTags}>
            {tagsOpen ? <ChevronDown size={12} strokeWidth={2} aria-hidden /> : <ChevronRight size={12} strokeWidth={2} aria-hidden />}
            Tags
            {allTags.length > 0 && <span className="nav-count">{allTags.length}</span>}
          </button>
          {allTags.length > 0 && <IconButton icon={SlidersHorizontal} label="Manage tags" size="sm" className="side-icon-btn" onClick={() => setManaging(true)} />}
        </div>
        {tagsOpen && (
          <div className="sidebar-tags">
            {visibleTags.length ? (
              visibleTags.map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  className="tag-link"
                  onClick={() => {
                    navigate(`/search?q=${encodeURIComponent("#" + t.tag)}`);
                    onNavigate();
                  }}
                >
                  <span className="tag-dot" style={{ background: colorVar(data.tagMeta[t.tag]?.color ?? "", "var(--side-muted)") }} aria-hidden />
                  <span className="tag-name">{t.tag}</span>
                  <span className="nav-count">{t.count}</span>
                </button>
              ))
            ) : (
              <p className="muted small">{allTags.length ? "All tags are hidden." : "Tags you add appear here."}</p>
            )}
            {tags.length > 10 && (
              <button type="button" className="tag-more" onClick={() => setShowAllTags((v) => !v)}>
                {showAllTags ? "Show fewer" : `Show ${tags.length - 10} more`}
              </button>
            )}
            {hiddenCount > 0 && (
              <button type="button" className="tag-more" onClick={() => setManaging(true)}>
                {hiddenCount} hidden
              </button>
            )}
          </div>
        )}
      </div>
      <div className="sidebar-foot">
        <NavLink to="/settings" className={({ isActive }) => cx("nav-item", isActive && "nav-active")} title={collapsed ? "Settings" : undefined} onClick={onNavigate}>
          <span className="nav-icon">
            <Settings size={17} strokeWidth={1.9} aria-hidden />
          </span>
          <span className="nav-label">Settings</span>
        </NavLink>
        <SaveIndicator />
      </div>
      <TagManager open={managing} onClose={() => setManaging(false)} />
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
      className="capture-modal"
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
        {INBOX_KINDS.map((k) => {
          const Icon = INBOX_KIND_ICON[k.value];
          return (
            <Chip key={k.value} selected={kind === k.value} onClick={() => setKind(k.value)}>
              <Icon size={13} strokeWidth={1.9} aria-hidden />
              {k.label}
            </Chip>
          );
        })}
      </div>
      <TagInput value={tags} onChange={setTags} placeholder="Tags (optional)" />
      {kind !== "link" && isUrl(text.trim()) && (
        <p className="capture-hint">
          Looks like a link.{" "}
          <button type="button" className="link-btn" onClick={() => setKind("link")}>
            Save it as a link
          </button>
        </p>
      )}
    </Modal>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const [captureOpen, setCaptureOpen] = useState(false);
  const [preset, setPreset] = useState<{ text?: string; kind?: InboxKind }>({});
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === "1");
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
  // Hamburger: on small screens it opens the overlay; on desktop it collapses the sidebar to icons.
  const toggleNav = () => {
    if (window.matchMedia(MOBILE_QUERY).matches) {
      setNavOpen((v) => !v);
      return;
    }
    setCollapsed((v) => {
      localStorage.setItem(COLLAPSED_KEY, v ? "0" : "1");
      return !v;
    });
  };
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setNavOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navOpen]);
  // New page: start at the top (the window scrolls, not <main>). Hash links scroll themselves.
  useEffect(() => {
    if (!location.hash) window.scrollTo({ top: 0 });
  }, [location.pathname, location.hash]);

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
  const isSettings = location.pathname.startsWith("/settings");
  const isSearch = location.pathname.startsWith("/search");
  const CurrentIcon = current?.icon ?? (isSettings ? Settings : isSearch ? Search : undefined);
  const currentLabel = current?.label ?? (isSettings ? "Settings" : isSearch ? "Search" : "");
  const currentTo = current?.to ?? (isSettings ? "/settings" : isSearch ? "/search" : "/");

  return (
    <ShellCtx.Provider value={api}>
      <div className="app">
        <Sidebar open={navOpen} collapsed={collapsed} onNavigate={() => setNavOpen(false)} />
        {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden />}
        <div className="main-col">
          <div className="topbar">
            <button
              type="button"
              className="icon-btn menu-btn"
              aria-label={navOpen ? "Close menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-expanded={navOpen || !collapsed}
              onClick={toggleNav}
            >
              <Menu size={18} strokeWidth={1.75} className="menu-icon-mobile" aria-hidden />
              {collapsed ? <PanelLeftOpen size={18} strokeWidth={1.75} className="menu-icon-desk" aria-hidden /> : <PanelLeftClose size={18} strokeWidth={1.75} className="menu-icon-desk" aria-hidden />}
            </button>
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/" className="crumb-root" aria-current={location.pathname === "/" ? "page" : undefined}>
                Workbench
              </Link>
              {currentLabel && (
                <>
                  <span className="crumb-sep" aria-hidden>
                    /
                  </span>
                  <Link to={currentTo} className="crumb-current" aria-current={location.pathname === currentTo ? "page" : undefined}>
                    {CurrentIcon && <CurrentIcon size={15} strokeWidth={1.9} aria-hidden />}
                    {currentLabel}
                  </Link>
                </>
              )}
            </nav>
            <button type="button" className="search-trigger" onClick={() => openPalette()}>
              <Search size={14} strokeWidth={1.75} aria-hidden />
              <span>Search or jump to…</span>
              <kbd>⌘K</kbd>
            </button>
            <Button size="sm" variant="primary" icon={Plus} className="topbar-capture" onClick={() => openCapture()} aria-label="Quick capture (C)" title="Quick capture (C)">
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
