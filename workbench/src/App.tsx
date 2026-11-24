import { Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { FeedbackProvider } from "./components/feedback";
import { HomePage } from "./pages/Home";
import { InboxPage } from "./pages/Inbox";
import { IdeasPage } from "./pages/Ideas";
import { IdeaDetailPage } from "./pages/IdeaDetail";
import { ResearchPage } from "./pages/Research";
import { ResearchDetailPage } from "./pages/ResearchDetail";
import { ProjectsPage } from "./pages/Projects";
import { ProjectDetailPage } from "./pages/ProjectDetail";
import { TasksPage } from "./pages/Tasks";
import { JournalPage } from "./pages/Journal";
import { KnowledgePage } from "./pages/Knowledge";
import { SearchPage } from "./pages/Search";
import { SettingsPage } from "./pages/Settings";
import { NotFoundPage } from "./pages/NotFound";

export function App() {
  return (
    <FeedbackProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/inbox" element={<InboxPage />} />
          <Route path="/ideas" element={<IdeasPage />} />
          <Route path="/ideas/:id" element={<IdeaDetailPage />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/research/:id" element={<ResearchDetailPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/journal/:date" element={<JournalPage />} />
          <Route path="/knowledge" element={<KnowledgePage />} />
          <Route path="/knowledge/:slug" element={<KnowledgePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Shell>
    </FeedbackProvider>
  );
}
