import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckSquare, ExternalLink, FileText, Library, Lightbulb, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { deleteInbox, restoreInbox, triageInbox, updateInbox, type TriageTarget } from "../data/actions";
import { INBOX_KINDS } from "../data/meta";
import type { InboxKind } from "../data/types";
import { AutoTextarea, Button, Chip, EmptyState, IconButton, PageHeader, Select } from "../components/ui";
import { TagInput } from "../components/TagInput";
import { useFeedback } from "../components/feedback";
import { useShell } from "../components/Shell";
import { hostname, safeHref, timeAgo } from "../lib/utils";

const TARGETS: { value: TriageTarget; label: string; icon: typeof Lightbulb }[] = [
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
  const { openCapture } = useShell();
  const [filter, setFilter] = useState<InboxKind | "all">("all");

  const items = useMemo(
    () =>
      Object.values(data.inbox)
        .filter((i) => filter === "all" || i.kind === filter)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [data.inbox, filter],
  );
  const total = Object.keys(data.inbox).length;

  const move = (id: string, target: TriageTarget, open: boolean) => {
    const route = triageInbox(id, target);
    if (!route) return;
    if (open) navigate(route);
    else toast(`Moved to ${TARGETS.find((t) => t.value === target)?.label}`, { label: "Open", run: () => navigate(route) });
  };

  return (
    <div className="page">
      <PageHeader
        title="Inbox"
        subtitle={total ? `${total} item${total === 1 ? "" : "s"} to sort. Turn each into an idea, research, note or task, or delete it.` : "Everything you capture lands here first."}
        actions={
          <Button variant="primary" onClick={() => openCapture()}>
            Capture
          </Button>
        }
      />

      {total > 0 && (
        <div className="chips filter-bar" role="group" aria-label="Filter by type">
          <Chip selected={filter === "all"} onClick={() => setFilter("all")}>
            All
          </Chip>
          {INBOX_KINDS.map((k) => (
            <Chip key={k.value} selected={filter === k.value} onClick={() => setFilter(k.value)}>
              {k.label}
            </Chip>
          ))}
        </div>
      )}

      {items.length ? (
        <ul className="inbox-list">
          {items.map((item) => {
            const best = suggested(item.kind);
            const href = safeHref(item.url);
            return (
              <li key={item.id} className="inbox-item">
                <AutoTextarea
                  className="inbox-text"
                  value={item.text}
                  minRows={1}
                  aria-label="Captured text"
                  onChange={(e) => updateInbox(item.id, { text: e.target.value })}
                />
                <div className="inbox-meta">
                  <Select value={item.kind} onChange={(e) => updateInbox(item.id, { kind: e.target.value as InboxKind })} aria-label="Type" className="select-sm">
                    {INBOX_KINDS.map((k) => (
                      <option key={k.value} value={k.value}>
                        {k.label}
                      </option>
                    ))}
                  </Select>
                  <TagInput value={item.tags} onChange={(tags) => updateInbox(item.id, { tags })} />
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="small link-quiet inline-icon">
                      <ExternalLink size={12} strokeWidth={1.75} aria-hidden /> {hostname(href)}
                    </a>
                  )}
                  <span className="muted small">{timeAgo(item.createdAt)}</span>
                </div>
                <div className="inbox-actions">
                  <span className="muted small">Move to</span>
                  {TARGETS.map((t) => (
                    <Button
                      key={t.value}
                      size="sm"
                      variant={t.value === best ? "primary" : "default"}
                      icon={t.icon}
                      onClick={(e) => move(item.id, t.value, e.metaKey || e.ctrlKey || t.value !== "task")}
                      title={t.value === "task" ? "Create a task" : `Create and open (${t.label})`}
                    >
                      {t.label}
                    </Button>
                  ))}
                  <IconButton
                    icon={Trash2}
                    label="Delete"
                    onClick={() => {
                      deleteInbox(item.id);
                      toast("Deleted", { label: "Undo", run: () => restoreInbox(item) });
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState action={<Button onClick={() => openCapture()}>Capture something</Button>}>
          {total ? "Nothing of this type." : "Inbox zero. Press C anywhere to capture."}
        </EmptyState>
      )}
    </div>
  );
}
