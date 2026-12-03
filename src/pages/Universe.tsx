// Universe: every project, idea, research entry and board as a dot. Lines show how they
// connect: dashed for built-in relations (idea → project, research → idea…), solid and
// coloured for links you draw yourself. Drag dots, pan, zoom, Shift-click to connect.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Link2, Maximize, Minus, Network, Plus, RotateCcw, Rows3, Trash2, X } from "lucide-react";
import type { ColorKey, NodeCollection } from "../data/types";
import { useAppData } from "../data/store";
import { connect, deleteConnection, resetUniverseLayout, setNodePositions, updateConnection } from "../data/actions";
import { buildGraph, type GraphEdge, type GraphNode } from "../data/selectors";
import { ENTITY_COLOR, colorVar } from "../data/meta";
import { forceLayout, type Point } from "../lib/forceLayout";
import { Button, Chip, EmptyState, IconButton, Input, PageHeader, Segmented } from "../components/ui";
import { ColorPicker } from "../components/Appearance";
import { Picker } from "../components/Picker";
import { useFeedback } from "../components/feedback";
import { cx } from "../lib/utils";

const TYPES: { value: NodeCollection; label: string; shape: "circle" | "square" }[] = [
  { value: "projects", label: "Projects", shape: "circle" },
  { value: "ideas", label: "Ideas", shape: "circle" },
  { value: "research", label: "Research", shape: "circle" },
  { value: "boards", label: "Boards", shape: "square" },
];
const TYPE_LABEL: Record<NodeCollection, string> = { projects: "Project", ideas: "Idea", research: "Research", boards: "Board" };

function radius(n: GraphNode): number {
  const d = Math.min(n.degree, 6);
  if (n.ref.collection === "projects") return 13 + d * 1.2;
  if (n.ref.collection === "ideas") return 9 + d;
  return 7 + d * 0.6;
}

const short = (s: string, n = 24) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

interface View {
  x: number;
  y: number;
  k: number;
}

export function UniversePage() {
  const data = useAppData();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [include, setInclude] = useState<NodeCollection[]>(["projects", "ideas", "research", "boards"]);
  const [mode, setMode] = useState<"graph" | "list">("graph");
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [drag, setDrag] = useState<{ key: string; pos: Point } | null>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const svgRef = useRef<SVGSVGElement>(null);
  const gesture = useRef<{ kind: "node" | "pan"; key?: string; start: Point; origin: Point; moved: boolean; shift: boolean } | null>(null);
  const fitted = useRef(false);

  const graph = useMemo(() => buildGraph(data, include), [data, include]);
  const byKey = useMemo(() => new Map(graph.nodes.map((n) => [n.key, n])), [graph]);
  const layout = useMemo(() => {
    const fixed = Object.fromEntries(Object.entries(data.universe).filter(([k]) => byKey.has(k)));
    return forceLayout(
      graph.nodes.map((n) => ({ key: n.key, weight: n.ref.collection === "projects" ? 2.2 : 1 })),
      graph.edges,
      fixed,
    );
  }, [graph, byKey, data.universe]);
  const pos = (key: string): Point => (drag?.key === key ? drag.pos : layout[key]);

  const neighbours = useMemo(() => {
    if (!selected) return null;
    const set = new Set<string>([selected]);
    graph.edges.forEach((e) => {
      if (e.from === selected) set.add(e.to);
      if (e.to === selected) set.add(e.from);
    });
    return set;
  }, [selected, graph]);

  const fit = () => {
    const svg = svgRef.current;
    if (!svg || !graph.nodes.length) return;
    const xs = graph.nodes.map((n) => layout[n.key].x);
    const ys = graph.nodes.map((n) => layout[n.key].y);
    const [minX, maxX, minY, maxY] = [Math.min(...xs) - 60, Math.max(...xs) + 60, Math.min(...ys) - 50, Math.max(...ys) + 60];
    const { width, height } = svg.getBoundingClientRect();
    const k = Math.min(1.15, Math.max(0.2, Math.min(width / (maxX - minX), height / (maxY - minY))));
    setView({ k, x: width / 2 - ((minX + maxX) / 2) * k, y: height / 2 - ((minY + maxY) / 2) * k });
  };

  // Fit once when the graph first has nodes (and again after a layout reset).
  useEffect(() => {
    if (mode !== "graph" || fitted.current || !graph.nodes.length) return;
    fitted.current = true;
    requestAnimationFrame(fit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [graph.nodes.length, mode]);

  // Wheel zoom around the cursor (needs a non-passive listener to stop page scroll).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      setView((v) => {
        const k = Math.min(3, Math.max(0.2, v.k * Math.exp(-e.deltaY * 0.0015)));
        return { k, x: mx - ((mx - v.x) / v.k) * k, y: my - ((my - v.y) / v.k) * k };
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [mode]);

  // Esc clears the selection.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector(".overlay")) setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const zoom = (factor: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const { width, height } = svg.getBoundingClientRect();
    setView((v) => {
      const k = Math.min(3, Math.max(0.2, v.k * factor));
      return { k, x: width / 2 - ((width / 2 - v.x) / v.k) * k, y: height / 2 - ((height / 2 - v.y) / v.k) * k };
    });
  };

  const linkTo = (from: string, to: string) => {
    const a = byKey.get(from);
    const b = byKey.get(to);
    if (!a || !b || from === to) return;
    connect(a.ref, b.ref, { color: "" });
    toast(`Connected “${short(a.label, 20)}” and “${short(b.label, 20)}”`);
  };

  const onNodeDown = (e: RPointerEvent, key: string) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    gesture.current = { kind: "node", key, start: { x: e.clientX, y: e.clientY }, origin: { ...layout[key] }, moved: false, shift: e.shiftKey };
  };
  const onBgDown = (e: RPointerEvent) => {
    (e.target as Element).setPointerCapture?.(e.pointerId);
    gesture.current = { kind: "pan", start: { x: e.clientX, y: e.clientY }, origin: { x: view.x, y: view.y }, moved: false, shift: false };
  };
  const onMove = (e: RPointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.start.x;
    const dy = e.clientY - g.start.y;
    if (Math.abs(dx) + Math.abs(dy) > 3) g.moved = true;
    if (!g.moved) return;
    if (g.kind === "node" && g.key) setDrag({ key: g.key, pos: { x: g.origin.x + dx / view.k, y: g.origin.y + dy / view.k } });
    else setView((v) => ({ ...v, x: g.origin.x + dx, y: g.origin.y + dy }));
  };
  const onUp = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    if (g.kind === "node" && g.key) {
      if (g.moved && drag) {
        setNodePositions({ [drag.key]: drag.pos });
        setDrag(null);
      } else if (g.shift && selected && selected !== g.key) {
        linkTo(selected, g.key);
      } else {
        setSelected((s) => (s === g.key ? null : g.key!));
      }
    } else if (!g.moved) setSelected(null);
  };

  const sel = selected ? byKey.get(selected) : undefined;
  const selEdges = sel ? graph.edges.filter((e) => e.from === sel.key || e.to === sel.key) : [];
  const nodeOptions = useMemo(
    () => graph.nodes.filter((n) => n.key !== selected).map((n) => ({ id: n.key, label: n.label, meta: TYPE_LABEL[n.ref.collection] })),
    [graph.nodes, selected],
  );
  const manualCount = Object.keys(data.connections).length;
  const total = Object.keys(data.projects).length + Object.keys(data.ideas).length + Object.keys(data.research).length + Object.keys(data.boards).length;

  return (
    <div className="page page-full">
      <PageHeader
        title="Universe"
        subtitle="See how everything connects. Dashed lines come from links you already made; solid coloured lines are connections you draw here."
        actions={
          <Segmented<"graph" | "list">
            label="View"
            value={mode}
            onChange={(m) => {
              setMode(m);
              fitted.current = false;
            }}
            options={[
              { value: "graph", label: "Graph", icon: Network },
              { value: "list", label: "List", icon: Rows3 },
            ]}
          />
        }
      />
      <div className="universe-bar">
        <div className="chips" role="group" aria-label="Show types">
          {TYPES.map((t) => {
            const on = include.includes(t.value);
            return (
              <Chip key={t.value} selected={on} onClick={() => setInclude((cur) => (on ? cur.filter((x) => x !== t.value) : [...cur, t.value]))}>
                <span className={cx("legend-shape", t.shape === "square" && "legend-square")} style={{ background: colorVar(ENTITY_COLOR[t.value]) }} aria-hidden />
                {t.label}
              </Chip>
            );
          })}
        </div>
        <span className="muted small universe-hint">
          {mode === "graph" ? "Click a dot to focus · Shift-click another to connect · drag to move · scroll to zoom" : `${manualCount} drawn connection${manualCount === 1 ? "" : "s"}`}
        </span>
      </div>

      {!total ? (
        <EmptyState action={<Link to="/ideas" className="btn btn-default">Add an idea</Link>}>Your universe is empty. Ideas, projects, research and boards appear here as dots.</EmptyState>
      ) : mode === "list" ? (
        <ConnectionList edges={graph.edges} byKey={byKey} />
      ) : (
        <div className="universe">
          <svg
            ref={svgRef}
            className="universe-svg"
            role="application"
            aria-label="Universe graph. Use the List view for a keyboard-friendly table of connections."
            onPointerDown={onBgDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
          >
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              {graph.edges.map((e) => {
                const a = pos(e.from);
                const b = pos(e.to);
                if (!a || !b) return null;
                const dim = neighbours && !(neighbours.has(e.from) && neighbours.has(e.to));
                const manual = e.kind === "manual";
                return (
                  <g key={e.key} className={cx("u-edge", dim && "u-dim")}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={manual ? colorVar(e.color, "var(--accent)") : "var(--border-strong)"}
                      strokeWidth={(manual ? 2.2 : 1.2) / Math.sqrt(view.k)}
                      strokeDasharray={manual ? undefined : "4 4"}
                    />
                    {manual && e.label && (
                      <text x={(a.x + b.x) / 2} y={(a.y + b.y) / 2 - 4 / view.k} className="u-edge-label" textAnchor="middle" style={{ fontSize: 10.5 / view.k, strokeWidth: 4 / view.k }}>
                        {short(e.label, 28)}
                      </text>
                    )}
                  </g>
                );
              })}
              {graph.nodes.map((n) => {
                const p = pos(n.key);
                const r = radius(n);
                const isSel = n.key === selected;
                const dim = neighbours && !neighbours.has(n.key);
                const showLabel = n.ref.collection === "projects" || n.degree > 0 || isSel || hover === n.key || view.k > 1.3;
                const fill = colorVar(n.color);
                return (
                  <g
                    key={n.key}
                    className={cx("u-node", isSel && "u-selected", dim && "u-dim")}
                    transform={`translate(${p.x} ${p.y})`}
                    onPointerDown={(e) => onNodeDown(e, n.key)}
                    onPointerEnter={() => setHover(n.key)}
                    onPointerLeave={() => setHover(null)}
                    tabIndex={0}
                    role="button"
                    aria-label={`${TYPE_LABEL[n.ref.collection]}: ${n.label}, ${n.degree} connection${n.degree === 1 ? "" : "s"}`}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (e.shiftKey && selected && selected !== n.key) linkTo(selected, n.key);
                        else setSelected(n.key);
                      }
                    }}
                  >
                    {/* Larger invisible hit target than the mark. */}
                    <circle r={r + 8} className="u-hit" />
                    {n.ref.collection === "boards" ? (
                      <rect x={-r} y={-r} width={r * 2} height={r * 2} rx={4} fill={fill} className="u-mark" />
                    ) : (
                      <circle r={r} fill={fill} className="u-mark" />
                    )}
                    {n.ref.collection === "projects" && <circle r={r + 4} className="u-orbit" stroke={fill} />}
                    {showLabel && (
                      <text y={r + 14 / view.k} textAnchor="middle" className="u-label" style={{ fontSize: 11.5 / view.k, strokeWidth: 4 / view.k }}>
                        {short(n.label)}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          <div className="universe-tools">
            <IconButton icon={Plus} label="Zoom in" onClick={() => zoom(1.25)} />
            <IconButton icon={Minus} label="Zoom out" onClick={() => zoom(0.8)} />
            <IconButton icon={Maximize} label="Fit to screen" onClick={fit} />
            <IconButton
              icon={RotateCcw}
              label="Reset layout"
              onClick={() => {
                resetUniverseLayout();
                fitted.current = false;
                setTimeout(fit, 0);
              }}
            />
          </div>

          {sel && (
            <aside className="universe-panel card" aria-label="Selected">
              <div className="universe-panel-head">
                <span className={cx("legend-shape", sel.ref.collection === "boards" && "legend-square")} style={{ background: colorVar(sel.color) }} aria-hidden />
                <span className="muted small">{TYPE_LABEL[sel.ref.collection]}</span>
                <IconButton icon={X} label="Close" size="sm" className="push-right" onClick={() => setSelected(null)} />
              </div>
              <h2 className="section-title">{sel.label}</h2>
              <div className="button-row">
                <Button size="sm" icon={ArrowUpRight} onClick={() => navigate(sel.route)}>
                  Open
                </Button>
                <Button size="sm" variant="primary" icon={Link2} onClick={() => setPicking(true)}>
                  Connect to…
                </Button>
              </div>
              <h3 className="field-label">Connections ({selEdges.length})</h3>
              {selEdges.length ? (
                <ul className="universe-links">
                  {selEdges.map((e) => {
                    const other = byKey.get(e.from === sel.key ? e.to : e.from)!;
                    return <EdgeRow key={e.key} edge={e} other={other} onFocus={() => setSelected(other.key)} />;
                  })}
                </ul>
              ) : (
                <p className="muted small">Not connected yet. Shift-click another dot, or use Connect to.</p>
              )}
            </aside>
          )}
        </div>
      )}

      <Picker
        open={picking}
        title={sel ? `Connect “${short(sel.label, 30)}” to…` : "Connect to…"}
        options={nodeOptions}
        selected={selEdges.map((e) => (e.from === selected ? e.to : e.from))}
        onToggle={(key, on) => {
          if (!sel) return;
          if (on) linkTo(sel.key, key);
          else {
            const manual = selEdges.find((e) => e.kind === "manual" && (e.from === key || e.to === key));
            if (manual?.connectionId) deleteConnection(manual.connectionId);
            else toast("That link comes from the records themselves. Unlink it there.");
          }
        }}
        onClose={() => setPicking(false)}
      />
    </div>
  );
}

function EdgeRow({ edge, other, onFocus }: { edge: GraphEdge; other: GraphNode; onFocus: () => void }) {
  const data = useAppData();
  const [editing, setEditing] = useState(false);
  const conn = edge.connectionId ? data.connections[edge.connectionId] : undefined;
  return (
    <li className="universe-link">
      <div className="universe-link-line">
        <span className={cx("u-swatch", edge.kind === "manual" ? "u-swatch-drawn" : "u-swatch-linked")} style={edge.kind === "manual" ? { background: colorVar(edge.color, "var(--accent)") } : undefined} aria-hidden />
        <button type="button" className="link-quiet universe-link-name" onClick={onFocus} title="Focus this dot">
          {short(other.label, 32)}
        </button>
        <span className="muted small">{edge.kind === "manual" ? edge.label || "drawn" : "linked"}</span>
        {conn && (
          <>
            <button type="button" className="link-quiet small" onClick={() => setEditing((v) => !v)} aria-expanded={editing}>
              Edit
            </button>
            <IconButton icon={Trash2} label="Remove connection" size="sm" onClick={() => deleteConnection(conn.id)} />
          </>
        )}
      </div>
      {conn && editing && (
        <div className="universe-link-edit">
          <Input value={conn.label} onChange={(e) => updateConnection(conn.id, { label: e.target.value })} placeholder="Label, e.g. shares code" aria-label="Connection label" />
          <ColorPicker value={conn.color} onChange={(color: ColorKey) => updateConnection(conn.id, { color })} label="Connection colour" />
        </div>
      )}
    </li>
  );
}

function ConnectionList({ edges, byKey }: { edges: GraphEdge[]; byKey: Map<string, GraphNode> }) {
  if (!edges.length) return <EmptyState>No connections yet. Link research to ideas, ideas to projects, or draw connections in the graph.</EmptyState>;
  const sorted = [...edges].sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "manual" ? -1 : 1));
  return (
    <div className="table-wrap card">
      <table className="table">
        <thead>
          <tr>
            <th>From</th>
            <th>To</th>
            <th>Connection</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e) => {
            const a = byKey.get(e.from)!;
            const b = byKey.get(e.to)!;
            return (
              <tr key={e.key}>
                <td>
                  <Link to={a.route}>{a.label}</Link> <span className="muted small">{TYPE_LABEL[a.ref.collection]}</span>
                </td>
                <td>
                  <Link to={b.route}>{b.label}</Link> <span className="muted small">{TYPE_LABEL[b.ref.collection]}</span>
                </td>
                <td>
                  <span className="inline-icon">
                    <span className={cx("u-swatch", e.kind === "manual" ? "u-swatch-drawn" : "u-swatch-linked")} style={e.kind === "manual" ? { background: colorVar(e.color, "var(--accent)") } : undefined} aria-hidden />
                    {e.kind === "manual" ? e.label || "Drawn" : "Linked record"}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

