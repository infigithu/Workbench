import { BookOpen, CheckSquare, FolderKanban, Home, Inbox, Lightbulb, Library, NotebookPen, type LucideIcon } from "lucide-react";

/** Main navigation. `key` is the second key of the "G then …" shortcut. */
export const NAV: { to: string; label: string; icon: LucideIcon; key: string }[] = [
  { to: "/", label: "Home", icon: Home, key: "h" },
  { to: "/inbox", label: "Inbox", icon: Inbox, key: "i" },
  { to: "/ideas", label: "Ideas", icon: Lightbulb, key: "d" },
  { to: "/research", label: "Research", icon: Library, key: "r" },
  { to: "/projects", label: "Projects", icon: FolderKanban, key: "p" },
  { to: "/tasks", label: "Tasks", icon: CheckSquare, key: "t" },
  { to: "/journal", label: "Journal", icon: NotebookPen, key: "j" },
  { to: "/knowledge", label: "Knowledge", icon: BookOpen, key: "k" },
];
