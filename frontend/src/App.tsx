import { Route, Routes } from "react-router";

import { AssistantPanel } from "./components/assistant/AssistantPanel";
import { AppShell } from "./components/layout/AppShell";
import { AdminPage } from "./pages/AdminPage";
import { AnomaliesPage } from "./pages/AnomaliesPage";
import { AnomalyPage } from "./pages/AnomalyPage";
import { AssistantPage } from "./pages/AssistantPage";
import { ComparePage } from "./pages/ComparePage";
import { DriverPage } from "./pages/DriverPage";
import { Overview } from "./pages/Overview";
import { ReplayPage } from "./pages/ReplayPage";
import { AssistantProvider, useAssistant } from "./state/assistant";
import { AdminProvider } from "./state/admin";
import { PageDriversProvider } from "./state/pageDrivers";
import { PreferencesProvider } from "./state/preferences";
import { useTabIcon } from "./state/siteSettings";

/** The shell with the docked panel, except on the assistant's own page, which holds the conversation itself. */
function Frame() {
  const { fullPage } = useAssistant();
  useTabIcon();
  return (
    <AppShell assistant={fullPage ? undefined : <AssistantPanel />}>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/driver" element={<DriverPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/anomalies" element={<AnomaliesPage />} />
        <Route path="/anomalies/:id" element={<AnomalyPage />} />
        <Route path="/replay" element={<ReplayPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/assistant" element={<AssistantPage />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AdminProvider>
        <AssistantProvider>
          <PageDriversProvider>
            <Frame />
          </PageDriversProvider>
        </AssistantProvider>
      </AdminProvider>
    </PreferencesProvider>
  );
}
