import { useToast } from "@hako/ui";
import { type ReactNode, useMemo, useState } from "react";
import { OverlayContext } from "../lib/app-context.js";
import { hako } from "../lib/hako-client.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import type { SmartViewDialogState } from "../models/smart-view-dialog-state.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { AddItemDialog } from "./add-item-dialog.js";
import { AppCommandPalette } from "./app-command-palette.js";
import { AppCommands } from "./app-commands.js";
import { NameDialog } from "./name-dialog.js";
import { ShortcutsDialog } from "./shortcuts-dialog.js";
import { Sidebar } from "./sidebar.js";
import { SmartViewDialog } from "./smart-view-dialog.js";

type Props = {
  session: SignedInSession;
  children: ReactNode;
};

export function AppShell({ session, children }: Props) {
  const [adding, setAdding] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [smartViewDialog, setSmartViewDialog] = useState<SmartViewDialogState>();
  const createProject = useLibraryMutation(hako.projects.create);
  const toast = useToast();

  const overlays = useMemo(
    () => ({
      openAddItem: () => setAdding(true),
      openPalette: () => setPaletteOpen((open) => !open),
      openShortcuts: () => setShortcutsOpen(true),
      openNewSmartView: (query = "") => setSmartViewDialog({ mode: "create", query }),
      openSmartViewDialog: setSmartViewDialog,
    }),
    [],
  );

  const [creatingProject, setCreatingProject] = useState(false);
  const handleNewProject = () => setCreatingProject(true);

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
      <SmartViewDialog state={smartViewDialog} onClose={() => setSmartViewDialog(undefined)} />
      <NameDialog
        open={creatingProject}
        onOpenChange={setCreatingProject}
        title="New project"
        label="Name"
        submitLabel="Create project"
        onSubmit={async (name) => {
          await createProject.mutateAsync({ name });
          toast.show({ message: `Created project "${name}"`, tone: "success" });
        }}
      />
    </OverlayContext.Provider>
  );
}
