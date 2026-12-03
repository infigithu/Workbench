import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckSquare, ExternalLink, FileText, Library, Lightbulb, MessageCircle, Plus, Trash2, type LucideIcon } from "lucide-react";
import { INBOX_KIND_ICON } from "../components/icons";
import { useAppData } from "../data/store";
import { captureInbox, deleteInbox, restoreInbox, triageInbox, updateInbox, type TriageTarget } from "../data/actions";
import { INBOX_KINDS } from "../data/meta";
import type { InboxKind } from "../data/types";
import { AutoTextarea, Button, Chip, EmptyState, IconButton, PageHeader, Segmented, Select } from "../components/ui";
import { TagInput } from "../components/TagInput";
import { useFeedback } from "../components/feedback";
import { hostname, isUrl, safeHref, timeAgo } from "../lib/utils";

const TARGETS: { value: TriageTarget; label: string; icon: LucideIcon }[] = [
  { value: "idea", label: "Idea", icon: Lightbulb },
  { value: "research", label: "Research", icon: Library },
  { value: "note", label: "Note", icon: FileText },
  { value: "task", label: "Task", icon: CheckSquare },
];

/** Suggested destination based on what was captured. */
function suggested(kind: InboxKind): TriageTarget {
  if (kind === "idea") return "idea";
  if (kind === "task" || kind === "reminder") return "task";
  if (kind === "link" || kind === "research") return "research";
  return "note";
}

export function InboxPage() {
  const data = useAppData();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [filter, setFilter] = useState<InboxKind | "all">("all");
  const [order, setOrder] = useState<"new" | "old">("new");
  const [draft, setDraft] = useState("");

  const all = useMemo(() => Object.values(data.inbox), [data.inbox]);
  const counts = useMemo(() => {
    const c = {} as Record<InboxKind, number>;
    all.forEach((i) => (c[i.kind] = (c[i.kind] ?? 0) + 1));
    return c;
  }, [all]);
  const items = useMemo(
    () =>
      all
        .filter((i) => filter === "all" || i.kind === filter)
        .sort((a, b) => (order === "new" ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt))),
    [all, filter, order],
  );
  const total = all.length;

  const move = (id: string, target: TriageTarget, open: boolean) => {
    const route = triageInbox(id, target);
    if (!route) return;
    if (open) navigate(route);
    else toast(`Moved to ${TARGETS.find((t) => t.value === target)?.label}`, { label: "Open", run: () => navigate(route) });
  };

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    captureInbox(text, isUrl(text) ? "link" : filter === "all" ? "thought" : filter);
    setDraft("");
  };

  return (
    <div className="page">
      <PageHeader
        title="Inbox"
        subtitle={total ? `${total} item${total === 1 ? "" : "s"} to sort. Turn each into an idea, research, a note or a task.` : "Everything you capture lands here first."}
      />

      <form
        className="quick-add inbox-add"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Plus size={16} strokeWidth={1.75} aria-hidden className="muted" />
        <input className="quick-add-input" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a thought, link or task and press Enter…" aria-label="Add to inbox" />
        <Button type="submit" size="sm" disabled={!draft.trim()}>
          Add
        </Button>
      </form>

      {total > 0 && (
        <div className="toolbar">
          <div className="chips" role="group" aria-label="Filter by type">
            <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
              All <span className="chip-count">{total}</span>
            </Chip>
            {INBOX_KINDS.filter((k) => counts[k.value]).map((k) => (
              <Chip key={k.value} selected={filter === k.value} onClick={() => setFilter(k.value)}>
                {k.label} <span className="chip-count">{counts[k.value]}</span>
              </Chip>
            ))}
          </div>
          <Segmented<"new" | "old">
            label="Order"
            value={order}
            onChange={setOrder}
            options={[
              { value: "new", label: "Newest" },
              { value: "old", label: "Oldest" },
            ]}
          />
        </div>
      )}

      {items.length ? (
        <ul className="inbox-list">
          {items.map((item) => {
            const best = suggested(item.kind);
            const href = safeHref(item.url);
            const Icon = INBOX_KIND_ICON[item.kind] ?? MessageCircle;
            return (
              <li key={item.id} className="inbox-item">
                <div className="inbox-head">
                  <span className="inbox-kind" aria-hidden>
                    <Icon size={15} strokeWidth={1.9} />
                  </span>
                  <Select value={item.kind} onChange={(e) => updateInbox(item.id, { kind: e.target.value as InboxKind })} aria-label="Type" className="select-sm select-quiet">
                    {INBOX_KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </Select>
                  <span className="muted small">· {timeAgo(item.createdAt)}</span>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="small link-quiet inline-icon inbox-host">
                      <ExternalLink size={12} strokeWidth={1.75} aria-hidden /> {hostname(href)}
                    </a>
                  )}
                  <IconButton
                    icon={Trash2}
                    label="Delete"
                    size="sm"
                    className="push-right"
                    onClick={() => {
                      deleteInbox(item.id);
                      toast("Deleted", { label: "Undo", run: () => restoreInbox(item) });
                    }}
                  />
                </div>
                <AutoTextarea className="inbox-text" value={item.text} minRows={1} aria-label="Captured text" onChange={(e) => updateInbox(item.id, { text: e.target.value })} />
                <div className="inbox-foot">
                  <TagInput value={item.tags} onChange={(tags) => updateInbox(item.id, { tags })} />
                  <div className="inbox-actions" role="group" aria-label="Move to">
                    <span className="muted small inline-icon">
                      Move to <ArrowRight size={12} strokeWidth={1.75} aria-hidden />
                    </span>
                    {TARGETS.map((t) => (
                      <Button
                        key={t.value}
                        size="sm"
                        variant={t.value === best ? "primary" : "default"}
                        icon={t.icon}
                        onClick={(e) => move(item.id, t.value, e.metaKey || e.ctrlKey || t.value !== "task")}
                        title={t.value === best ? `Suggested: ${t.label}` : t.value === "task" ? "Create a task" : `Create and open (${t.label})`}
                      >
                        {t.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState>{total ? "Nothing of this type." : "Inbox zero. Type above, or press C anywhere to capture."}</EmptyState>
      )}
    </div>
  );
}
