// Project icon + colour: the tile shown next to a project name, and the picker to change it.
import { useState } from "react";
import { Check } from "lucide-react";
import type { ColorKey, Project } from "../data/types";
import { COLORS, colorVar } from "../data/meta";
import { cx } from "../lib/utils";
import { PROJECT_ICONS, projectIcon } from "./icons";
import { Modal } from "./Modal";
import { Button, Input } from "./ui";

/**
 * Icon tile for a project. Renders NOTHING when the project has no icon,
 * so names line up normally without a placeholder.
 */
export function ProjectIcon({ project, size = "md" }: { project: Pick<Project, "icon" | "color">; size?: "sm" | "md" | "lg" }) {
  const Icon = projectIcon(project.icon);
  if (!Icon) return null;
  const px = size === "lg" ? 22 : size === "sm" ? 13 : 16;
  return (
    <span className={cx("p-icon", `p-icon-${size}`)} style={{ ["--p-color" as string]: colorVar(project.color, "var(--accent)") }} aria-hidden>
      <Icon size={px} strokeWidth={2} />
    </span>
  );
}

/** A small round swatch for a palette colour. */
export function ColorDot({ color, size = 8 }: { color: ColorKey; size?: number }) {
  if (!color) return null;
  return <span className="color-dot" style={{ background: colorVar(color), width: size, height: size }} aria-hidden />;
}

export function ColorPicker({ value, onChange, allowNone = true, label = "Colour" }: { value: ColorKey; onChange: (c: ColorKey) => void; allowNone?: boolean; label?: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {allowNone && (
        <button type="button" role="radio" aria-checked={!value} className={cx("swatch swatch-none", !value && "swatch-on")} onClick={() => onChange("")} title="No colour">
          <span aria-hidden>∅</span>
        </button>
      )}
      {COLORS.map((c) => (
        <button
          key={c.value}
          type="button"
          role="radio"
          aria-checked={value === c.value}
          aria-label={c.label}
          title={c.label}
          className={cx("swatch", value === c.value && "swatch-on")}
          style={{ background: colorVar(c.value) }}
          onClick={() => onChange(c.value)}
        >
          {value === c.value && <Check size={12} strokeWidth={3} aria-hidden />}
        </button>
      ))}
    </div>
  );
}

/** Modal to choose a project's icon and colour. */
export function AppearanceModal({
  open,
  project,
  onChange,
  onClose,
}: {
  open: boolean;
  project: Pick<Project, "icon" | "color" | "name">;
  onChange: (patch: Partial<Pick<Project, "icon" | "color">>) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const names = Object.keys(PROJECT_ICONS).filter((n) => n.includes(q.trim().toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="Icon and colour" footer={<Button onClick={onClose}>Done</Button>}>
      <div className="appearance-preview">
        {project.icon ? <ProjectIcon project={project} size="lg" /> : <span className="muted small">No icon. The name shows on its own.</span>}
        <strong>{project.name || "Untitled project"}</strong>
      </div>
      <div className="field">
        <span className="field-label">Colour</span>
        <ColorPicker value={project.color} onChange={(color) => onChange({ color })} />
      </div>
      <div className="field">
        <span className="field-label">Icon</span>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter icons…" aria-label="Filter icons" data-autofocus />
        <div className="icon-grid" role="radiogroup" aria-label="Icon">
          <button type="button" role="radio" aria-checked={!project.icon} className={cx("icon-choice", !project.icon && "icon-choice-on")} onClick={() => onChange({ icon: "" })}>
            <span className="small">None</span>
          </button>
          {names.map((n) => {
            const Icon = PROJECT_ICONS[n];
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={project.icon === n}
                aria-label={n}
                title={n}
                className={cx("icon-choice", project.icon === n && "icon-choice-on")}
                onClick={() => onChange({ icon: n })}
              >
                <Icon size={18} strokeWidth={1.75} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
