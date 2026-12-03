// Choose a built-in or user template (checklist, research or journal).
import { Link } from "react-router-dom";
import { FilePlus2, LayoutTemplate } from "lucide-react";
import type { TemplateKind } from "../data/types";
import { useAppData } from "../data/store";
import { isBuiltin, templatesOf, type AnyTemplate } from "../data/templates";
import { Modal } from "./Modal";
import { Button } from "./ui";

const BLANK: Record<TemplateKind, string> = {
  checklist: "Blank checklist",
  research: "Blank entry",
  journal: "Blank page",
};

export function TemplatePicker({
  open,
  kind,
  title,
  onPick,
  onClose,
  allowBlank = true,
}: {
  open: boolean;
  kind: TemplateKind;
  title: string;
  /** null = blank. */
  onPick: (t: AnyTemplate | null) => void;
  onClose: () => void;
  allowBlank?: boolean;
}) {
  const data = useAppData();
  const list = templatesOf(data.templates, kind);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      className="modal-wide"
      footer={
        <>
          <Link to="/templates" className="link-quiet small grow" onClick={onClose}>
            Manage templates
          </Link>
          <Button onClick={onClose}>Cancel</Button>
        </>
      }
    >
      <div className="tpl-grid">
        {allowBlank && (
          <button
            type="button"
            className="tpl-card tpl-blank"
            data-autofocus
            onClick={() => {
              onPick(null);
              onClose();
            }}
          >
            <FilePlus2 size={18} strokeWidth={1.75} aria-hidden />
            <span className="tpl-title">{BLANK[kind]}</span>
            <span className="tpl-desc">Start from scratch.</span>
          </button>
        )}
        {list.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tpl-card"
            onClick={() => {
              onPick(t);
              onClose();
            }}
          >
            <LayoutTemplate size={18} strokeWidth={1.75} aria-hidden />
            <span className="tpl-title">{t.title || "Untitled template"}</span>
            <span className="tpl-desc">{t.description || (kind === "checklist" ? `${t.items.length} items` : "Your template")}</span>
            <span className="tpl-meta">{isBuiltin(t) ? "Built-in" : "Yours"}{kind === "checklist" ? ` · ${t.items.length} items` : ""}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
