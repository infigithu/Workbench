import {
  BookOpen,
  CheckSquare,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  Library,
  Lightbulb,
  ListChecks,
  NotebookPen,
  Orbit,
  Palette,
  type LucideIcon,
} from "lucide-react";
import type { ColorKey } from "../data/types";

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Second key of the "G then …" shortcut. */
  key: string;
  group: "" | "Build" | "Write";
  color?: Exclude<ColorKey, "">;
}

/** Main navigation, in sidebar order. */
export const NAV: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, key: "h", group: "" },
  { to: "/inbox", label: "Inbox", icon: Inbox, key: "i", group: "", color: "yellow" },
  { to: "/tasks", label: "Tasks", icon: CheckSquare, key: "t", group: "", color: "green" },
  { to: "/ideas", label: "Ideas", icon: Lightbulb, key: "d", group: "Build", color: "orange" },
  { to: "/projects", label: "Projects", icon: FolderKanban, key: "p", group: "Build", color: "blue" },
  { to: "/research", label: "Research", icon: Library, key: "r", group: "Build", color: "aqua" },
  { to: "/inspiration", label: "Inspiration", icon: Palette, key: "b", group: "Build", color: "violet" },
  { to: "/checklists", label: "Checklists", icon: ListChecks, key: "l", group: "Build", color: "red" },
  { to: "/universe", label: "Universe", icon: Orbit, key: "u", group: "Build" },
  { to: "/journal", label: "Journal", icon: NotebookPen, key: "j", group: "Write", color: "magenta" },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen, key: "k", group: "Write" },
  { to: "/templates", label: "Templates", icon: LayoutTemplate, key: "m", group: "Write" },
];
