// Manage tags: rename (merges if the name exists), colour, show/hide in the sidebar, delete everywhere.
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { deleteTag, renameTag, setTagMeta } from "../data/actions";
import { tagCounts } from "../data/selectors";
import { colorVar } from "../data/meta";
import { normaliseTag } from "../lib/utils";
import { Modal } from "./Modal";
import { ColorPicker } from "./Appearance";
import { Button, IconButton, Input, Switch } from "./ui";
import { useFeedback } from "./feedback";

function TagRow({ tag, count }: { tag: string; count: number }) {
  const data = useAppData();
  const { confirm, toast } = useFeedback();
  const meta = data.tagMeta[tag] ?? { color: "", hidden: false };
  const [name, setName] = useState(tag);
  const [colors, setColors] = useState(false);
  const exists = (t: string) => t !== tag && tagCounts(data).some((x) => x.tag === t);

  const commit = async () => {
    const next = normaliseTag(name);
    if (!next || next === tag) {
      setName(tag);
      return;
    }
    if (exists(next) && !(await confirm({ title: `Merge #${tag} into #${next}?`, message: `Both tags exist. Every record tagged #${tag} will be tagged #${next} instead.`, confirmLabel: "Merge tags" }))) {
      setName(tag);
      return;
    }
    renameTag(tag, next);
    toast(`Renamed to #${next}`);
  };

  return (
    <li className="tagm-row">
      <div className="tagm-line">
        <button type="button" className="tagm-dot" style={{ background: colorVar(meta.color, "var(--surface-2)") }} aria-label={`Colour for #${tag}`} aria-expanded={colors} onClick={() => setColors((v) => !v)} />
        <Input
          value={name}
          aria-label={`Rename #${tag}`}
          onChange={(e) => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
            if (e.key === "Escape") setName(tag);
          }}
        />
        <span className="muted small tabular tagm-count" title={`Used on ${count} record${count === 1 ? "" : "s"}`}>
          {count}
        </span>
        <Switch checked={!meta.hidden} onChange={(v) => setTagMeta(tag, { hidden: !v })} label={meta.hidden ? `Show #${tag} in sidebar` : `Hide #${tag} from sidebar`} />
        <IconButton
          icon={Trash2}
          label={`Delete #${tag}`}
          size="sm"
          onClick={async () => {
            if (await confirm({ title: `Delete #${tag}?`, message: `It will be removed from ${count} record${count === 1 ? "" : "s"}. The records themselves are kept.`, confirmLabel: "Delete tag", danger: true })) {
              deleteTag(tag);
              toast(`Deleted #${tag}`);
            }
          }}
        />
      </div>
      {colors && <ColorPicker value={meta.color} onChange={(color) => setTagMeta(tag, { color })} label={`Colour for #${tag}`} />}
    </li>
  );
}

export function TagManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const data = useAppData();
  const tags = tagCounts(data);
  return (
    <Modal open={open} onClose={onClose} title="Manage tags" footer={<Button onClick={onClose}>Done</Button>}>
      {tags.length ? (
        <>
          <p className="muted small">Rename to merge, pick a colour, or switch a tag off to hide it from the sidebar.</p>
          <ul className="tagm-list">
            {tags.map((t) => (
              <TagRow key={t.tag} tag={t.tag} count={t.count} />
            ))}
          </ul>
        </>
      ) : (
        <p className="muted">No tags yet. Add tags to any idea, project, task or note.</p>
      )}
    </Modal>
  );
}
