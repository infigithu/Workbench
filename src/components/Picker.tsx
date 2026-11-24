import { useMemo, useState } from "react";
import { Check } from "lucide-react";
import { Modal } from "./Modal";
import { Button, Input } from "./ui";
import { cx } from "../lib/utils";

export interface PickerOption {
  id: string;
  label: string;
  meta?: string;
}

/** Searchable multi-select used to link records together. */
export function Picker({
  open,
  title,
  options,
  selected,
  onToggle,
  onClose,
  onCreate,
  createLabel,
}: {
  open: boolean;
  title: string;
  options: PickerOption[];
  selected: string[];
  onToggle: (id: string, on: boolean) => void;
  onClose: () => void;
  onCreate?: (name: string) => void;
  createLabel?: string;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? options.filter((o) => o.label.toLowerCase().includes(s)) : options;
  }, [q, options]);

  return (
    <Modal open={open} onClose={onClose} title={title} footer={<Button onClick={onClose}>Done</Button>}>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search" data-autofocus />
      <ul className="picker-list">
        {filtered.map((o) => {
          const on = selected.includes(o.id);
          return (
            <li key={o.id}>
              <button type="button" className={cx("picker-item", on && "picker-on")} aria-pressed={on} onClick={() => onToggle(o.id, !on)}>
                <span className="picker-check">{on && <Check size={14} strokeWidth={2} aria-hidden />}</span>
                <span className="row-title">{o.label}</span>
                {o.meta && <span className="row-meta">{o.meta}</span>}
              </button>
            </li>
          );
        })}
        {!filtered.length && <li className="muted picker-empty">No matches.</li>}
      </ul>
      {onCreate && q.trim() && (
        <Button
          icon={undefined}
          onClick={() => {
            onCreate(q.trim());
            setQ("");
          }}
        >
          {createLabel ?? "Create"} “{q.trim()}”
        </Button>
      )}
    </Modal>
  );
}
