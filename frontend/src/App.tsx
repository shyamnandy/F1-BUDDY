import { Route, Routes } from "react-router";

import { AssistantPanel } from "./components/assistant/AssistantPanel";
import { AppShell } from "./components/layout/AppShell";
import { AssistantPage } from "./pages/AssistantPage";
import { Overview } from "./pages/Overview";
import { AssistantProvider, useAssistant } from "./state/assistant";
import { PreferencesProvider } from "./state/preferences";

/** The shell with the docked panel, except on the assistant's own page, which holds the conversation itself. */
function Frame() {
  const { fullPage } = useAssistant();
  return (
    <AppShell assistant={fullPage ? undefined : <AssistantPanel />}>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/assistant" element={<AssistantPage />} />
      </Routes>
    </AppShell>
  );
}

export default function App() {
  return (
    <PreferencesProvider>
      <AssistantProvider>
        <Frame />
      </AssistantProvider>
    </PreferencesProvider>
  );
}
