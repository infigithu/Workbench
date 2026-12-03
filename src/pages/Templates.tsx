// Templates for checklists, research and journal entries. Built-ins are read-only
// (duplicate one to customise it); your own templates are fully editable.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Copy, Eye, Play, Plus, Trash2 } from "lucide-react";
import type { Template, TemplateKind } from "../data/types";
import { useAppData } from "../data/store";
import { createChecklist, createResearch, createTemplate, deleteTemplate, saveJournal, updateTemplate } from "../data/actions";
import { isBuiltin, itemsToText, templatesOf, textToItems, type AnyTemplate } from "../data/templates";
import { AutoTextarea, Button, EmptyState, Field, IconButton, Input, PageHeader, Tabs } from "../components/ui";
import { MarkdownEditor, MarkdownView } from "../components/Markdown";
import { Modal } from "../components/Modal";
import { useFeedback } from "../components/feedback";
import { todayKey } from "../lib/utils";

const KIND_LABEL: Record<TemplateKind, string> = { checklist: "Checklists", research: "Research", journal: "Journal" };

function TemplatePreview({ t }: { t: AnyTemplate }) {
  if (t.kind === "checklist")
    return (
      <div className="prose">
        <MarkdownView source={itemsToText(t.items).replace(/^(?!##)(.+)$/gm, "- [ ] $1")} />
      </div>
    );
  return <MarkdownView source={t.body} />;
}

function TemplateEditor({ t }: { t: Template }) {
  const [text, setText] = useState(() => itemsToText(t.items));
  return (
    <div className="tpl-editor">
      <div className="grid-2">
        <Field label="Name">
          <Input value={t.title} onChange={(e) => updateTemplate(t.id, { title: e.target.value })} placeholder="Template name" />
        </Field>
        <Field label="Description">
          <Input value={t.description} onChange={(e) => updateTemplate(t.id, { description: e.target.value })} placeholder="When to use it" />
        </Field>
      </div>
      {t.kind === "checklist" ? (
        <Field label="Items" hint="One item per line. Start a line with ## to begin a section.">
          <AutoTextarea
            minRows={6}
            value={text}
            spellCheck
            onChange={(e) => {
              setText(e.target.value);
              updateTemplate(t.id, { items: textToItems(e.target.value) });
            }}
            placeholder={"## Before launch\nTest on a phone\nWrite the privacy note"}
          />
        </Field>
      ) : (
        <MarkdownEditor label="Template body" value={t.body} onChange={(body) => updateTemplate(t.id, { body })} placeholder="Headings, prompts and checkboxes that every new entry should start with." />
      )}
    </div>
  );
}

export function TemplatesPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const { confirm, toast } = useFeedback();
  const [kind, setKind] = useState<TemplateKind>("checklist");
  const [preview, setPreview] = useState<AnyTemplate | null>(null);
  const [openId, setOpenId] = useState<string>("");
  const list = templatesOf(data.templates, kind);

  const use = (t: AnyTemplate) => {
    if (t.kind === "checklist") {
      const c = createChecklist({ templateId: t.id });
      navigate(`/checklists#${c.id}`);
    } else if (t.kind === "research") {
      const r = createResearch({ title: "", body: t.body, kind: "research" });
      navigate(`/research/${r.id}`);
    } else {
      const key = todayKey();
      const existing = data.journal[key]?.body ?? "";
      saveJournal(key, existing.trim() ? `${existing.trimEnd()}\n\n${t.body}` : t.body);
      navigate(`/journal/${key}`);
    }
  };

  const duplicate = (t: AnyTemplate) => {
    const copy = createTemplate({ kind: t.kind, title: `${t.title} (copy)`, description: t.description, body: t.body, items: t.items.map((i) => ({ ...i })) });
    setOpenId(copy.id);
    toast("Duplicated. Edit your copy below.");
  };

  return (
    <div className="page">
      <PageHeader
        title="Templates"
        subtitle="Starting points for checklists, research entries and journal pages. Duplicate a built-in to make it your own."
        actions={
          <Button
            variant="primary"
            icon={Plus}
            onClick={() => {
              const t = createTemplate({ kind, title: `New ${kind} template` });
              setOpenId(t.id);
            }}
          >
            New template
          </Button>
        }
      />
      <Tabs<TemplateKind>
        value={kind}
        onChange={(k) => {
          setKind(k);
          setOpenId("");
        }}
        tabs={(["checklist", "research", "journal"] as TemplateKind[]).map((k) => ({ value: k, label: KIND_LABEL[k], count: templatesOf(data.templates, k).length }))}
      />
      {list.length ? (
        <ul className="tpl-list">
          {list.map((t) => {
            const builtin = isBuiltin(t);
            const open = openId === t.id && !builtin;
            return (
              <li key={t.id} className="card tpl-row">
                <div className="tpl-row-head">
                  <button type="button" className="tpl-row-main" onClick={() => (builtin ? setPreview(t) : setOpenId(open ? "" : t.id))} aria-expanded={builtin ? undefined : open}>
                    <span className="row-title">{t.title || "Untitled template"}</span>
                    <span className="row-sub">{t.description || (t.kind === "checklist" ? `${t.items.length} items` : "")}</span>
                  </button>
                  <span className="tpl-badge">{builtin ? "Built-in" : "Yours"}</span>
                  {t.kind === "checklist" && <span className="muted small tabular">{t.items.length} items</span>}
                  <IconButton icon={Eye} label="Preview" size="sm" onClick={() => setPreview(t)} />
                  <IconButton icon={Copy} label="Duplicate" size="sm" onClick={() => duplicate(t)} />
                  {!builtin && (
                    <IconButton
                      icon={Trash2}
                      label="Delete template"
                      size="sm"
                      onClick={async () => {
                        if (await confirm({ title: `Delete “${t.title || "template"}”?`, message: "Checklists and entries already made from it are kept.", confirmLabel: "Delete", danger: true })) deleteTemplate(t.id);
                      }}
                    />
                  )}
                  <Button size="sm" icon={Play} onClick={() => use(t)}>
                    Use
                  </Button>
                </div>
                {open && <TemplateEditor t={data.templates[t.id]} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>No templates.</EmptyState>
      )}
      <Modal
        open={!!preview}
        onClose={() => setPreview(null)}
        title={preview?.title ?? "Preview"}
        className="modal-wide"
        footer={
          preview && (
            <>
              <Button icon={Copy} onClick={() => { duplicate(preview); setPreview(null); }}>
                Duplicate
              </Button>
              <Button variant="primary" icon={Play} onClick={() => { use(preview); setPreview(null); }}>
                Use template
              </Button>
            </>
          )
        }
      >
        {preview && <TemplatePreview t={preview} />}
      </Modal>
    </div>
  );
}
