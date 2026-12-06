import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ChallengesPage } from './pages/ChallengesPage';
import { DashboardPage } from './pages/DashboardPage';
import { PatternDetailPage } from './pages/PatternDetailPage';
import { PatternsLibraryPage } from './pages/PatternsLibraryPage';
import { PlaygroundPage } from './pages/PlaygroundPage';
import { SettingsPage } from './pages/SettingsPage';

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
      </Routes>
    </BrowserRouter>
  );
}
