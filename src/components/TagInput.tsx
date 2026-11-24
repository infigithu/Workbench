import { useId, useMemo, useState } from "react";
import { useAppData } from "../data/store";
import { allTags } from "../data/selectors";
import { normaliseTag, uniq } from "../lib/utils";
import { Chip } from "./ui";

/** Comma/Enter separated tags with suggestions from existing tags. */
export function TagInput({ value, onChange, placeholder = "Add tag…" }: { value: string[]; onChange: (tags: string[]) => void; placeholder?: string }) {
  const data = useAppData();
  const [draft, setDraft] = useState("");
  const listId = useId();
  const suggestions = useMemo(() => allTags(data).filter((t) => !value.includes(t)), [data, value]);

  const commit = (raw: string) => {
    const parts = raw.split(",").map(normaliseTag).filter(Boolean);
    if (parts.length) onChange(uniq([...value, ...parts]));
    setDraft("");
  };

  return (
    <div className="tag-input">
      {value.map((t) => (
        <Chip key={t} onRemove={() => onChange(value.filter((x) => x !== t))}>
          #{t}
        </Chip>
      ))}
      <input
        className="tag-input-field"
        value={draft}
        list={listId}
        placeholder={value.length ? "" : placeholder}
        aria-label="Add tag"
        onChange={(e) => {
          const v = e.target.value;
          if (v.endsWith(",")) commit(v);
          else setDraft(v);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => draft && commit(draft)}
      />
      <datalist id={listId}>
        {suggestions.slice(0, 30).map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
    </div>
  );
}
