import { AppShell } from "./components/app-shell.js";
import { RequireSession } from "./components/require-session.js";
import { useAppPath } from "./hooks/use-app-path.js";
import { HomePage } from "./pages/home-page.js";
import { SettingsPage } from "./pages/settings-page.js";

export function App() {
  const { path, navigate } = useAppPath();

  return (
    <RequireSession>
      {(session) => (
        <AppShell session={session} path={path} navigate={navigate}>
          {path === "/settings" ? <SettingsPage /> : <HomePage />}
        </AppShell>
      )}
    </RequireSession>
  );
}
