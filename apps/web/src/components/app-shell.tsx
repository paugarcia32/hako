import { type ReactNode, useMemo, useState } from "react";
import { OverlayContext } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { AddItemDialog } from "./add-item-dialog.js";
import { AppCommandPalette } from "./app-command-palette.js";
import { AppCommands } from "./app-commands.js";
import { ShortcutsDialog } from "./shortcuts-dialog.js";
import { Sidebar } from "./sidebar.js";

type Props = {
  session: SignedInSession;
  children: ReactNode;
};

export function AppShell({ session, children }: Props) {
  const [adding, setAdding] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const createProject = useLibraryMutation(hako.projects.create);

  const overlays = useMemo(
    () => ({
      openAddItem: () => setAdding(true),
      openPalette: () => setPaletteOpen((open) => !open),
      openShortcuts: () => setShortcutsOpen(true),
    }),
    [],
  );

  // TODO(ui): a Dialog for naming the project comes with plan 03's screens.
  function handleNewProject() {
    const name = window.prompt("New project name")?.trim();
    if (name) createProject.mutate({ name }, { onError: (err) => window.alert(errorMessage(err)) });
  }

  return (
    <OverlayContext.Provider value={overlays}>
      <div className="flex min-h-screen flex-col bg-app text-primary md:flex-row">
        <Sidebar
          session={session}
          onSearch={() => setPaletteOpen(true)}
          onAddItem={overlays.openAddItem}
          onNewProject={handleNewProject}
        />
        <main className="min-w-0 flex-1 border-l bg-surface px-4 py-6 md:px-8 md:pt-12">
          <div className="mx-auto max-w-5xl">{children}</div>
        </main>
      </div>
      <AppCommands onNewProject={handleNewProject} />
      <AppCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <AddItemDialog open={adding} onClose={() => setAdding(false)} />
    </OverlayContext.Provider>
  );
}
