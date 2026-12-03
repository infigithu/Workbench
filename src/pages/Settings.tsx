import { useRef, useState } from "react";
import { Download, Upload, Trash2 } from "lucide-react";
import { getState, replaceAll, storageSize, useAppData } from "../data/store";
import { emptyData, normaliseData } from "../data/factories";
import { Button, Chip, PageHeader, Section } from "../components/ui";
import { useFeedback } from "../components/feedback";
import { getTheme, setTheme, type ThemePref } from "../lib/theme";
import { todayKey } from "../lib/utils";

const SHORTCUTS: [string, string][] = [
  ["⌘/Ctrl + K", "Command palette and search"],
  ["C", "Quick capture"],
  ["/", "Search"],
  ["G then H · I · T", "Go to Dashboard, Inbox, Tasks"],
  ["G then D · P · R · B · L · U", "Go to Ideas, Projects, Research, Inspiration (boards), Checklists, Universe"],
  ["G then J · K · M", "Go to Journal, Knowledge, Templates"],
  ["G then S", "Settings"],
  ["⌘/Ctrl + Enter", "Save capture · switch editor to Read"],
  ["⌘B · ⌘I · ⌘E", "Bold · italic · inline code (editor)"],
  ["⌘⇧K", "Insert link (editor)"],
  ["Tab · ⇧Tab", "Indent · outdent list (editor)"],
  ["Alt + ↑ / ↓", "Move a checklist item"],
  ["Shift + click", "Connect two dots (Universe)"],
];

export function SettingsPage() {
  const data = useAppData();
  const { confirm, toast } = useFeedback();
  const [theme, setThemeState] = useState<ThemePref>(getTheme());
  const fileRef = useRef<HTMLInputElement>(null);

  const counts = {
    "Inbox items": Object.keys(data.inbox).length,
    Ideas: Object.keys(data.ideas).length,
    "Research entries": Object.keys(data.research).length,
    Projects: Object.keys(data.projects).length,
    Tasks: Object.keys(data.tasks).length,
    "Journal entries": Object.keys(data.journal).length,
    Checklists: Object.keys(data.checklists).length,
    "Inspiration boards": Object.keys(data.boards).length,
    Pins: Object.keys(data.pins).length,
    Connections: Object.keys(data.connections).length,
    "Your templates": Object.keys(data.templates).length,
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify(getState(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `workbench-backup-${todayKey()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast("Backup downloaded");
  };

  const importData = async (file: File) => {
    try {
      const parsed = normaliseData(JSON.parse(await file.text()));
      const n = Object.keys(parsed.ideas).length + Object.keys(parsed.research).length + Object.keys(parsed.projects).length + Object.keys(parsed.tasks).length;
      const ok = await confirm({
        title: "Replace all data with this backup?",
        message: `The file contains ${n} ideas, research entries, projects and tasks (plus inbox and journal). Your current data will be replaced. Export a backup first if unsure.`,
        confirmLabel: "Replace data",
        danger: true,
      });
      if (!ok) return;
      replaceAll(parsed);
      toast("Backup imported");
    } catch (err) {
      toast(`Import failed: ${err instanceof Error ? err.message : "unreadable file"}`);
    }
  };

  const reset = async () => {
    const ok = await confirm({
      title: "Delete all data?",
      message: "Every inbox item, idea, research entry, project, task, checklist, board, template and journal entry in this browser will be removed. This can't be undone.",
      confirmLabel: "Delete everything",
      danger: true,
    });
    if (!ok) return;
    replaceAll(emptyData());
    toast("All data deleted");
  };

  return (
    <div className="page">
      <PageHeader title="Settings" />

      <Section title="Appearance">
        <div className="chips" role="radiogroup" aria-label="Theme">
          {(["light", "dark", "system"] as ThemePref[]).map((t) => (
            <Chip
              key={t}
              selected={theme === t}
              onClick={() => {
                setTheme(t);
                setThemeState(t);
              }}
            >
              {t === "light" ? "Light" : t === "dark" ? "Dark" : "Match system"}
            </Chip>
          ))}
        </div>
      </Section>

      <Section title="Your data">
        <p className="small">
          Everything is stored in <strong>this browser</strong> (local storage) and saves automatically. Nothing is sent to a server. Images and videos on
          boards are stored as links, not files. Clearing browser data or using another device means starting empty, so <strong>export a backup regularly</strong>.
        </p>
        <dl className="stats">
          {Object.entries(counts).map(([k, v]) => (
            <div key={k} className="stat">
              <dt className="muted small">{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
          <div className="stat">
            <dt className="muted small">Storage used</dt>
            <dd>{(storageSize() / 1024).toFixed(1)} KB</dd>
          </div>
        </dl>
        <div className="button-row">
          <Button icon={Download} onClick={exportData}>
            Export backup (JSON)
          </Button>
          <Button icon={Upload} onClick={() => fileRef.current?.click()}>
            Import backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) importData(f);
              e.target.value = "";
            }}
          />
          <Button variant="danger" icon={Trash2} onClick={reset}>
            Delete all data
          </Button>
        </div>
      </Section>

      <Section title="Keyboard shortcuts">
        <table className="table shortcuts">
          <tbody>
            {SHORTCUTS.map(([k, v]) => (
              <tr key={k}>
                <td>
                  <kbd>{k}</kbd>
                </td>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="About">
        <p className="small muted">Workbench 0.2 · Local-first. A database and sync are planned; see docs/ROADMAP.md in the project.</p>
      </Section>
    </div>
  );
}
