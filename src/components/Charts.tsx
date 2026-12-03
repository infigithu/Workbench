// Small, dependency-free charts for the dashboard. Rules (DESIGN.md §2, §6):
// thin marks with 4px rounded data ends anchored to the baseline, 2px surface gaps,
// text always in text tokens (colour only on the mark), hover tooltip on every mark,
// and a visually hidden table so nothing relies on colour or hover alone.
import { useState, type ReactNode } from "react";
import type { ColorKey } from "../data/types";
import { colorVar } from "../data/meta";
import { cx } from "../lib/utils";

export interface Datum {
  key: string;
  label: string;
  value: number;
  color?: ColorKey;
  /** Optional link/handler when the bar is clicked. */
  onClick?: () => void;
}

function SrTable({ caption, rows }: { caption: string; rows: { label: string; value: ReactNode }[] }) {
  return (
    <table className="sr-only">
      <caption>{caption}</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <th scope="row">{r.label}</th>
            <td>{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Horizontal bars with labels and values always visible. Good for counts by category. */
export function BarList({ data, caption, emptyText = "Nothing yet." }: { data: Datum[]; caption: string; emptyText?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  if (!total) return <p className="muted small pad-y">{emptyText}</p>;
  return (
    <div className="barlist" aria-label={caption}>
      {data.map((d) => {
        const pct = total ? Math.round((d.value / total) * 100) : 0;
        const body = (
          <>
            <span className="barlist-label">{d.label}</span>
            <span className="barlist-track" aria-hidden>
              <span className="barlist-bar" style={{ width: `${d.value ? Math.max(2, (d.value / max) * 100) : 0}%`, background: colorVar(d.color, "var(--accent)") }} />
            </span>
            <span className="barlist-value">{d.value}</span>
            <span className="chart-tip" role="presentation">
              {d.label}: <strong>{d.value}</strong> ({pct}%)
            </span>
          </>
        );
        return d.onClick ? (
          <button key={d.key} type="button" className="barlist-row" onClick={d.onClick}>
            {body}
          </button>
        ) : (
          <div key={d.key} className="barlist-row">
            {body}
          </div>
        );
      })}
      <SrTable caption={caption} rows={data.map((d) => ({ label: d.label, value: d.value }))} />
    </div>
  );
}

/** One stacked bar showing how a whole splits into parts, with a legend underneath. */
export function StackBar({ data, caption }: { data: Datum[]; caption: string }) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const shown = data.filter((d) => d.value > 0);
  return (
    <div className="stackbar" aria-label={caption}>
      <div className="stackbar-track" aria-hidden>
        {total ? (
          shown.map((d) => (
            <span key={d.key} className="stackbar-seg" style={{ flexGrow: d.value, background: colorVar(d.color, "var(--accent)") }}>
              <span className="chart-tip">
                {d.label}: <strong>{d.value}</strong> ({Math.round((d.value / total) * 100)}%)
              </span>
            </span>
          ))
        ) : (
          <span className="stackbar-empty" />
        )}
      </div>
      <ul className="legend">
        {data.map((d) => (
          <li key={d.key}>
            {d.onClick ? (
              <button type="button" className="legend-item" onClick={d.onClick}>
                <span className="legend-swatch" style={{ background: colorVar(d.color, "var(--accent)") }} aria-hidden />
                {d.label}
                <span className="legend-value">{d.value}</span>
              </button>
            ) : (
              <span className="legend-item">
                <span className="legend-swatch" style={{ background: colorVar(d.color, "var(--accent)") }} aria-hidden />
                {d.label}
                <span className="legend-value">{d.value}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
      <SrTable caption={caption} rows={data.map((d) => ({ label: d.label, value: d.value }))} />
    </div>
  );
}

/** Vertical columns over time (one series). Hover shows the exact value; the peak is labelled. */
export function ColumnChart({
  data,
  caption,
  color = "green",
  formatLabel,
  unit,
}: {
  data: { key: string; value: number }[];
  caption: string;
  color?: ColorKey;
  formatLabel: (key: string) => string;
  unit: [string, string];
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((n, d) => n + d.value, 0);
  const W = 100 / data.length;
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const u = (n: number) => `${n} ${n === 1 ? unit[0] : unit[1]}`;

  return (
    <div className="columns" aria-label={caption}>
      <div className="columns-plot" onMouseLeave={() => setHover(null)}>
        <span className="columns-gridline" style={{ bottom: "100%" }} aria-hidden />
        <span className="columns-gridline" style={{ bottom: "50%" }} aria-hidden />
        {data.map((d, i) => (
          <div
            key={d.key}
            className={cx("columns-col", hover === i && "columns-col-hover")}
            style={{ left: `${i * W}%`, width: `${W}%` }}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            tabIndex={0}
            aria-label={`${formatLabel(d.key)}: ${u(d.value)}`}
          >
            <span className="columns-bar" style={{ height: d.value ? `${Math.max(3, (d.value / max) * 100)}%` : "2px", background: d.value ? colorVar(color) : "var(--border)" }} />
            {i === peak && d.value > 0 && hover === null && <span className="columns-peak" style={{ bottom: `${(d.value / max) * 100}%` }}>{d.value}</span>}
            {hover === i && (
              <span className="chart-tip chart-tip-on" style={{ bottom: `${Math.max(8, (d.value / max) * 100)}%` }}>
                {formatLabel(d.key)}: <strong>{u(d.value)}</strong>
              </span>
            )}
          </div>
        ))}
      </div>
      <div className="columns-x" aria-hidden>
        <span>{formatLabel(data[0]?.key ?? "")}</span>
        <span>{formatLabel(data[data.length - 1]?.key ?? "")}</span>
      </div>
      <p className="sr-only">
        {caption}. Total {u(total)}.
      </p>
      <SrTable caption={caption} rows={data.map((d) => ({ label: formatLabel(d.key), value: d.value }))} />
    </div>
  );
}

/** Tick meter: a row of thin bars, the first `pct` of them filled. Used on stat cards. */
export function Meter({ value, max, label, ticks = 18 }: { value: number; max: number; label: string; ticks?: number }) {
  const pct = max > 0 ? Math.min(1, value / max) : 0;
  const on = Math.round(pct * ticks);
  return (
    <span className="meter" role="img" aria-label={`${label}: ${Math.round(pct * 100)}%`}>
      {Array.from({ length: ticks }, (_, i) => (
        <span key={i} className={cx("meter-tick", i < on && "meter-on")} />
      ))}
    </span>
  );
}

/** Monochrome shades for part-to-whole charts, darkest first (tokens --chart-1…5). */
const SHADES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

/**
 * Donut with the total in the centre and a legend that always shows count and share.
 * Max five parts (shades run darkest → lightest in the given order).
 */
export function Donut({ data, caption, totalLabel }: { data: { key: string; label: string; value: number; onClick?: () => void }[]; caption: string; totalLabel: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  const size = 148;
  const stroke = 16;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const gap = total && data.filter((d) => d.value).length > 1 ? 3 : 0;
  let offset = 0;
  const active = data.find((d) => d.key === hover);
  return (
    <div className="donut" aria-label={caption}>
      <div className="donut-figure" style={{ width: size, height: size }} aria-hidden>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--chart-muted)" strokeWidth={stroke} />
          {total > 0 &&
            data.map((d, i) => {
              if (!d.value) return null;
              const len = (d.value / total) * c;
              const seg = (
                <circle
                  key={d.key}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={SHADES[i % SHADES.length]}
                  strokeWidth={hover === d.key ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0.5, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  onMouseEnter={() => setHover(d.key)}
                  onMouseLeave={() => setHover(null)}
                />
              );
              offset += len;
              return seg;
            })}
        </svg>
        <span className="donut-center">
          <span className="donut-total">{active ? active.value : total}</span>
          <span className="donut-label">{active ? active.label : totalLabel}</span>
        </span>
      </div>
      <ul className="donut-legend">
        {data.map((d, i) => {
          const body = (
            <>
              <span className="legend-shape" style={{ background: SHADES[i % SHADES.length] }} aria-hidden />
              <span className="donut-legend-label">{d.label}</span>
              <span className="donut-legend-value">{d.value}</span>
              <span className="donut-legend-pct">{total ? Math.round((d.value / total) * 100) : 0}%</span>
            </>
          );
          return (
            <li key={d.key} onMouseEnter={() => setHover(d.key)} onMouseLeave={() => setHover(null)}>
              {d.onClick ? (
                <button type="button" className="donut-legend-row" onClick={d.onClick}>
                  {body}
                </button>
              ) : (
                <span className="donut-legend-row">{body}</span>
              )}
            </li>
          );
        })}
      </ul>
      <SrTable caption={caption} rows={data.map((d) => ({ label: d.label, value: d.value }))} />
    </div>
  );
}

/**
 * Two series per day: records created (light bar) and tasks completed (ink bar), side by side.
 * Y gridlines are labelled; hovering a day shows both values.
 */
export function ActivityChart({ data, formatLabel, caption }: { data: { day: string; created: number; completed: number }[]; formatLabel: (day: string, long?: boolean) => string; caption: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const rawMax = Math.max(1, ...data.map((d) => Math.max(d.created, d.completed)));
  const step = Math.max(1, Math.ceil(rawMax / 4));
  const max = step * Math.ceil(rawMax / step);
  const ticks = Array.from({ length: max / step + 1 }, (_, i) => i * step);
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const h = (v: number) => `${(v / max) * 100}%`;
  return (
    <div className="actchart" aria-label={caption}>
      <div className="actchart-plot" onMouseLeave={() => setHover(null)}>
        <div className="actchart-y" aria-hidden>
          {[...ticks].reverse().map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        <div className="actchart-area">
          {ticks.map((t) => (
            <span key={t} className="actchart-grid" style={{ bottom: h(t) }} aria-hidden />
          ))}
          {data.map((d, i) => (
            <div
              key={d.day}
              className={cx("actchart-col", hover === i && "actchart-col-on")}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              tabIndex={0}
              aria-label={`${formatLabel(d.day, true)}: ${d.created} created, ${d.completed} completed`}
            >
              <span className="actchart-bar actchart-created" style={{ height: d.created ? h(d.created) : "2px" }} />
              <span className="actchart-bar actchart-completed" style={{ height: d.completed ? h(d.completed) : "2px" }} />
              {hover === i && (
                <span className="actchart-tip" style={{ bottom: `min(calc(${h(Math.max(d.created, d.completed))} + 8px), calc(100% - 56px))` }}>
                  <strong>{formatLabel(d.day, true)}</strong>
                  <span>
                    <i className="legend-shape actchart-key-completed" aria-hidden /> Completed <b>{d.completed}</b>
                  </span>
                  <span>
                    <i className="legend-shape actchart-key-created" aria-hidden /> Created <b>{d.created}</b>
                  </span>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="actchart-x" aria-hidden>
        {data.map((d, i) => (
          <span key={d.day}>{i % labelEvery === 0 || (i === data.length - 1 && i % labelEvery > labelEvery / 2) ? formatLabel(d.day) : ""}</span>
        ))}
      </div>
      <SrTable caption={caption} rows={data.map((d) => ({ label: formatLabel(d.day, true), value: `${d.created} created, ${d.completed} completed` }))} />
    </div>
  );
}

/** Radial ring for a single percentage (e.g. overall progress). */
export function Ring({ value, max, size = 56, color = "var(--accent)", label }: { value: number; max: number; size?: number; color?: string; label: string }) {
  const pct = max ? value / max : 0;
  const r = (size - 8) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="ring" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(pct * 100)}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={6} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={6}
          strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="ring-text">{Math.round(pct * 100)}%</span>
    </span>
  );
}
