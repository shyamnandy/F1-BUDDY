import { Route, Routes } from "react-router";

import { AssistantPanel } from "./components/assistant/AssistantPanel";
import { AppShell } from "./components/layout/AppShell";
import { Overview } from "./pages/Overview";
import { AssistantProvider } from "./state/assistant";
import { PreferencesProvider } from "./state/preferences";

export default function App() {
  return (
    <PreferencesProvider>
      <AssistantProvider>
        <AppShell assistant={<AssistantPanel />}>
          <Routes>
            <Route path="/" element={<Overview />} />
          </Routes>
        </AppShell>
      </AssistantProvider>
    </PreferencesProvider>
  );
}
