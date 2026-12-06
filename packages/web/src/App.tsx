import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ChallengesPage } from './pages/ChallengesPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatternDetailPage } from './pages/PatternDetailPage';
import { PatternsLibraryPage } from './pages/PatternsLibraryPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { SettingsPage } from './pages/SettingsPage';
import { SdDashboardPage } from './pages/sd/SdDashboardPage';
import { SdLearningMapPage } from './pages/sd/SdLearningMapPage';
import { SdLessonPage } from './pages/sd/SdLessonPage';
import { SdReviewPage } from './pages/sd/SdReviewPage';
import { SdSkillsPage } from './pages/sd/SdSkillsPage';
import { SdWorldPage } from './pages/sd/SdWorldPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            <AppShell>
              <DashboardPage />
            </AppShell>
          }
        />
        <Route
          path="/patterns"
          element={
            <AppShell>
              <PatternsLibraryPage />
            </AppShell>
          }
        />
        <Route
          path="/patterns/:id"
          element={
            <AppShell>
              <PatternDetailPage />
            </AppShell>
          }
        />
        <Route
          path="/challenges"
          element={
            <AppShell>
              <ChallengesPage />
            </AppShell>
          }
        />
        <Route
          path="/playground/:challengeId"
          element={
            <AppShell fullBleed>
              <PlaygroundPage />
            </AppShell>
          }
        />
        <Route
          path="/settings"
          element={
            <AppShell>
              <SettingsPage />
            </AppShell>
          }
        />

        {/* System Design Track */}
        <Route
          path="/sd"
          element={
            <AppShell>
              <SdDashboardPage />
            </AppShell>
          }
        />
        <Route
          path="/sd/map"
          element={
            <AppShell>
              <SdLearningMapPage />
            </AppShell>
          }
        />
        <Route
          path="/sd/worlds/:worldId"
          element={
            <AppShell>
              <SdWorldPage />
            </AppShell>
          }
        />
        <Route
          path="/sd/lessons/:lessonId"
          element={
            <AppShell>
              <SdLessonPage />
            </AppShell>
          }
        />
        <Route
          path="/sd/review"
          element={
            <AppShell>
              <SdReviewPage />
            </AppShell>
          }
        />
        <Route
          path="/sd/skills"
          element={
            <AppShell>
              <SdSkillsPage />
            </AppShell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
