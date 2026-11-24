import { useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import type { LinkRef } from "../data/types";
import { hostname, safeHref, uid } from "../lib/utils";
import { Button, IconButton, Input } from "./ui";

/** Editable list of labelled external links. */
export function LinkList({ value, onChange }: { value: LinkRef[]; onChange: (links: LinkRef[]) => void }) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const href = safeHref(url);

  const add = () => {
    if (!href) return;
    onChange([...value, { id: uid(), label: label.trim() || hostname(href) || href, url: href }]);
    setLabel("");
    setUrl("");
  };

  return (
    <div className="link-list">
      {value.length > 0 && (
        <ul className="rows">
          {value.map((l) => (
            <li key={l.id} className="row">
              <a className="row-main" href={l.url} target="_blank" rel="noopener noreferrer">
                <ExternalLink size={14} strokeWidth={1.75} aria-hidden />
                <span className="row-title">{l.label}</span>
                <span className="row-meta">{hostname(l.url)}</span>
              </a>
              <IconButton icon={Trash2} label={`Remove ${l.label}`} size="sm" onClick={() => onChange(value.filter((x) => x.id !== l.id))} />
            </li>
          ))}
        </ul>
      )}
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" aria-label="Link URL" />
        <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label (optional)" aria-label="Link label" />
        <Button type="submit" icon={Plus} disabled={!href}>
          Add link
        </Button>
      </form>
    </div>
  );
}
