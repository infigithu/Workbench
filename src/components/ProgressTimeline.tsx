// Progress as a timeline: one dot per milestone on a line, labels alternating above and
// below so long names never collide. A dot is hollow (not started), part-filled (in
// progress) or solid with a check (done). The line fills up to the last finished milestone.
import { Check } from "lucide-react";
import type { Milestone } from "../data/selectors";
import { cx } from "../lib/utils";

export function ProgressTimeline({ milestones, color = "var(--accent)", onSelect, compact = false }: { milestones: Milestone[]; color?: string; onSelect?: (m: Milestone) => void; compact?: boolean }) {
  if (!milestones.length) return null;
  const doneUpTo = (() => {
    let last = -1;
    milestones.forEach((m, i) => {
      if (m.total && m.done >= m.total) last = i;
    });
    return last;
  })();
  const n = milestones.length;
  const fillPct = n === 1 ? (doneUpTo === 0 ? 100 : 0) : doneUpTo < 0 ? 0 : (doneUpTo / (n - 1)) * 100;

  return (
    <div className={cx("timeline", compact && "timeline-compact")} style={{ ["--tl-color" as string]: color }}>
      <ol className="timeline-track" style={{ minWidth: compact ? undefined : `${Math.max(n * 110, 320)}px` }}>
        <span className="timeline-line" aria-hidden>
          <span className="timeline-fill" style={{ width: `${fillPct}%` }} />
        </span>
        {milestones.map((m, i) => {
          const state = m.total && m.done >= m.total ? "done" : m.done > 0 ? "partial" : "todo";
          const pct = m.total ? m.done / m.total : 0;
          const left = n === 1 ? 50 : (i / (n - 1)) * 100;
          const Tag = onSelect ? "button" : "span";
          return (
            <li key={m.id} className={cx("tl-item", i % 2 ? "tl-below" : "tl-above", `tl-${state}`)} style={{ left: `${left}%` }}>
              <Tag
                {...(onSelect ? { type: "button" as const, onClick: () => onSelect(m) } : {})}
                className="tl-dot"
                style={{ ["--tl-pct" as string]: `${pct * 360}deg` }}
                aria-label={`${m.label}: ${m.done} of ${m.total} done`}
                title={`${m.label}: ${m.done}/${m.total}`}
              >
                {state === "done" && <Check size={compact ? 9 : 12} strokeWidth={3} aria-hidden />}
              </Tag>
              {!compact && (
                <span className="tl-label">
                  <span className="tl-name">{m.label}</span>
                  <span className="tl-count">
                    {m.done}/{m.total}
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
