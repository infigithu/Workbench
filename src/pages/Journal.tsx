import { useMemo } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { useAppData } from "../data/store";
import { deleteJournal, saveJournal } from "../data/actions";
import { JOURNAL_TEMPLATE } from "../data/meta";
import { Button, IconButton, Input } from "../components/ui";
import { MarkdownEditor } from "../components/Markdown";
import { useFeedback } from "../components/feedback";
import { useTouchRecent } from "./shared";
import { addDays, cx, excerpt, formatDay, isValidDateKey, todayKey } from "../lib/utils";

export function JournalPage() {
  const { date } = useParams();
  const data = useAppData();
  const navigate = useNavigate();
  const { confirm } = useFeedback();
  const key = date && isValidDateKey(date) ? date : "";
  const entry = key ? data.journal[key] : undefined;
  useTouchRecent("journal", key, !!entry);

  const entries = useMemo(() => Object.values(data.journal).filter((j) => j.body.trim()).sort((a, b) => b.id.localeCompare(a.id)), [data.journal]);

  if (!key) return <Navigate to={`/journal/${todayKey()}`} replace />;
  const isToday = key === todayKey();
  const body = entry?.body ?? "";

  return (
    <div className="page journal-layout">
      <div className="journal-main">
        <div className="journal-nav">
          <IconButton icon={ChevronLeft} label="Previous day" onClick={() => navigate(`/journal/${addDays(key, -1)}`)} />
          <h1 className="page-title journal-date">{formatDay(key, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h1>
          <IconButton icon={ChevronRight} label="Next day" onClick={() => navigate(`/journal/${addDays(key, 1)}`)} />
          <Input type="date" value={key} onChange={(e) => isValidDateKey(e.target.value) && navigate(`/journal/${e.target.value}`)} aria-label="Pick a date" className="journal-picker" />
          {!isToday && (
            <Button size="sm" onClick={() => navigate(`/journal/${todayKey()}`)}>
              Today
            </Button>
          )}
          {entry && (
            <IconButton
              icon={Trash2}
              label="Delete entry"
              onClick={async () => {
                if (await confirm({ title: "Delete this journal entry?", confirmLabel: "Delete", danger: true })) deleteJournal(key);
              }}
            />
          )}
        </div>
        {!body.trim() && (
          <div className="callout">
            <span>Start from the daily prompts: worked on, learned, ideas, observations, explore later.</span>
            <Button size="sm" onClick={() => saveJournal(key, JOURNAL_TEMPLATE)}>
              Use template
            </Button>
          </div>
        )}
        <MarkdownEditor key={key} label="Entry" value={body} onChange={(v) => saveJournal(key, v)} minRows={14} placeholder="What happened today? What did you learn? What do you want to explore?" />
      </div>
      <aside className="journal-side">
        <h2 className="section-title">Entries</h2>
        {entries.length ? (
          <ul className="journal-list">
            {entries.map((j) => (
              <li key={j.id}>
                <Link to={`/journal/${j.id}`} className={cx("journal-link", j.id === key && "journal-link-active")}>
                  <span>{formatDay(j.id, { weekday: "short", day: "numeric", month: "short" })}</span>
                  <span className="muted small">{excerpt(j.body, 50)}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted small">Your past entries will be listed here.</p>
        )}
      </aside>
    </div>
  );
}
