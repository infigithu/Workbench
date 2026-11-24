import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import type { CollectionKey } from "../data/types";
import { touchRecent } from "../data/actions";
import { EmptyState } from "../components/ui";
import { timeAgo } from "../lib/utils";

/** Records the item in "Continue" / recent list when a detail page opens. */
export function useTouchRecent(collection: CollectionKey, id: string | undefined, exists: boolean) {
  useEffect(() => {
    if (id && exists) touchRecent(collection, id);
  }, [collection, id, exists]);
}

export function MissingRecord({ what, back }: { what: string; back: string }) {
  return (
    <div className="page">
      <EmptyState action={<Link to={back} className="btn btn-default">Back</Link>}>This {what} doesn't exist. It may have been deleted.</EmptyState>
    </div>
  );
}

export function DetailTop({ back, backLabel, updatedAt, actions }: { back: string; backLabel: string; updatedAt?: string; actions?: ReactNode }) {
  return (
    <div className="detail-top">
      <Link to={back} className="back-link">
        <ArrowLeft size={14} strokeWidth={1.75} aria-hidden /> {backLabel}
      </Link>
      <div className="detail-top-right">
        {updatedAt && <span className="muted small">Edited {timeAgo(updatedAt)}</span>}
        {actions}
      </div>
    </div>
  );
}

/** Big borderless title input used at the top of detail pages. */
export function TitleInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <input
      className="title-input"
      value={value}
      placeholder={placeholder}
      aria-label="Title"
      autoFocus={!value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
