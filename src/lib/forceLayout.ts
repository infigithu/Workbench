// Minimal force-directed layout for the Universe view. Pure and deterministic:
// the same graph gives the same picture. Saved positions are treated as fixed.
export interface LayoutNode {
  key: string;
  /** Heavier nodes (projects) pull their neighbours in and push others away more. */
  weight: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Small deterministic hash → [0, 1). */
function rand(key: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export function forceLayout(
  nodes: LayoutNode[],
  edges: { from: string; to: string }[],
  fixed: Record<string, Point> = {},
  opts: { iterations?: number; linkLength?: number } = {},
): Record<string, Point> {
  const iterations = opts.iterations ?? 300;
  const L = opts.linkLength ?? 110;
  const pos: Record<string, Point> = {};
  const n = nodes.length;
  const radius = Math.max(120, Math.sqrt(n) * 70);
  nodes.forEach((node) => {
    pos[node.key] = fixed[node.key] ? { ...fixed[node.key] } : { x: (rand(node.key, 1) - 0.5) * radius * 2, y: (rand(node.key, 2) - 0.5) * radius * 2 };
  });
  const weight = new Map(nodes.map((x) => [x.key, x.weight]));
  const links = edges.filter((e) => pos[e.from] && pos[e.to]);

  for (let it = 0; it < iterations; it++) {
    const temp = 1 - it / iterations; // cooling
    const disp: Record<string, Point> = {};
    nodes.forEach((a) => (disp[a.key] = { x: 0, y: 0 }));
    // Repulsion between every pair.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = nodes[i].key;
        const b = nodes[j].key;
        let dx = pos[a].x - pos[b].x;
        let dy = pos[a].y - pos[b].y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) {
          dx = rand(a + b, 3) - 0.5;
          dy = rand(b + a, 4) - 0.5;
          d2 = 0.01;
        }
        const f = (L * L * Math.sqrt((weight.get(a) ?? 1) * (weight.get(b) ?? 1))) / d2;
        const d = Math.sqrt(d2);
        disp[a].x += (dx / d) * f;
        disp[a].y += (dy / d) * f;
        disp[b].x -= (dx / d) * f;
        disp[b].y -= (dy / d) * f;
      }
    }
    // Springs along edges.
    for (const e of links) {
      const dx = pos[e.from].x - pos[e.to].x;
      const dy = pos[e.from].y - pos[e.to].y;
      const d = Math.max(0.1, Math.sqrt(dx * dx + dy * dy));
      const f = ((d - L) / d) * 0.5;
      disp[e.from].x -= dx * f;
      disp[e.from].y -= dy * f;
      disp[e.to].x += dx * f;
      disp[e.to].y += dy * f;
    }
    // Gentle gravity keeps islands on screen.
    for (const node of nodes) {
      disp[node.key].x -= pos[node.key].x * 0.02;
      disp[node.key].y -= pos[node.key].y * 0.02;
    }
    const maxStep = 30 * temp + 1;
    for (const node of nodes) {
      if (fixed[node.key]) continue;
      const d = disp[node.key];
      const len = Math.sqrt(d.x * d.x + d.y * d.y) || 1;
      const step = Math.min(len, maxStep);
      pos[node.key].x += (d.x / len) * step;
      pos[node.key].y += (d.y / len) * step;
    }
  }
  return pos;
}
