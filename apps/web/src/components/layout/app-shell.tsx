import type { ProjectSummary } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useMatches, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useCallback, useMemo, useState } from "react";
import {
  ImportIntakeContext,
  OverlayContext,
  PanelSlotContext,
  SessionContext,
} from "../../lib/app-context.js";
import type { ExportDialogState } from "../../models/export-dialog-state.js";
import type { FeedDialogState } from "../../models/feed-dialog-state.js";
import type { ProjectDialogState } from "../../models/project-dialog-state.js";
import type { SignedInSession } from "../../models/signed-in-session.js";
import type { SmartViewDialogState } from "../../models/smart-view-dialog-state.js";
import { ExportDialog } from "../exports/export-dialog.js";
import { AddFeedDialog } from "../feeds/add-feed-dialog.js";
import { FeedDialogs } from "../feeds/feed-dialogs.js";
import { AddItemDialog } from "../items/add-item-dialog.js";
import { DeleteProjectDialog } from "../projects/delete-project-dialog.js";
import { ProjectDialog } from "../projects/project-dialog.js";
import { SmartViewDialog } from "../search/smart-view-dialog.js";
import { AppCommandPalette } from "./app-command-palette.js";
import { AppCommands } from "./app-commands.js";
import { ShortcutsDialog } from "./shortcuts-dialog.js";
import { Sidebar } from "./sidebar.js";
import { useFileIntake } from "./use-file-intake.js";

type Props = {
  session: SignedInSession;
  children: ReactNode;
};

export function AppShell({ session, children }: Props) {
  const toast = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [addingFile, setAddingFile] = useState<File>();
  const [pendingImport, setPendingImport] = useState<File>();
  const [exportDialog, setExportDialog] = useState<ExportDialogState>();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [smartViewDialog, setSmartViewDialog] = useState<SmartViewDialogState>();
  const [projectDialog, setProjectDialog] = useState<ProjectDialogState>();
  const [deletingProject, setDeletingProject] = useState<ProjectSummary>();
  const [addingFeed, setAddingFeed] = useState<{ url?: string }>();
  const [feedDialog, setFeedDialog] = useState<FeedDialogState>();
  const fullBleed = useMatches({
    select: (matches) => matches.some((match) => match.staticData.fullBleed),
  });
  const [panelSlot, setPanelSlot] = useState<HTMLElement>();

  const overlays = useMemo(
    () => ({
      openAddItem: () => setAdding(true),
      openImport: (file?: File) => {
        setPendingImport(file);
        void navigate({ to: "/settings/import", search: {} });
      },
      openExport: (query?: string) => setExportDialog({ query }),
      openPalette: () => setPaletteOpen((open) => !open),
      openShortcuts: () => setShortcutsOpen(true),
      openNewSmartView: (query = "") => setSmartViewDialog({ mode: "create", query }),
      openSmartViewDialog: setSmartViewDialog,
      openProjectDialog: setProjectDialog,
      openDeleteProject: setDeletingProject,
      openAddFeed: (url?: string) => setAddingFeed(url ? { url } : {}),
      openFeedDialog: setFeedDialog,
    }),
    [navigate],
  );
  const importIntake = useMemo(
    () => ({ file: pendingImport, clear: () => setPendingImport(undefined) }),
    [pendingImport],
  );

  const panelSlotRef = useCallback(
    (el: HTMLDivElement | null) => setPanelSlot(el ?? undefined),
    [],
  );
  const handleNewProject = () => setProjectDialog({ mode: "create" });
  const handleFile = useCallback((file: File) => {
    setAddingFile(file);
    setAdding(true);
  }, []);
  const handleImportFile = overlays.openImport;
  const handleUnsupported = useCallback(
    () => toast.show({ message: "Hako can't read this kind of file", tone: "danger" }),
    [toast],
  );
  useFileIntake({
    onFile: handleFile,
    onImportFile: handleImportFile,
    onUnsupported: handleUnsupported,
  });

  return (
    <SessionContext.Provider value={session}>
      <PanelSlotContext.Provider value={panelSlot}>
        <OverlayContext.Provider value={overlays}>
          <ImportIntakeContext.Provider value={importIntake}>
            <div className="flex min-h-screen flex-col bg-app text-primary md:flex-row">
              <Sidebar
                session={session}
                onSearch={() => setPaletteOpen(true)}
                onAddItem={overlays.openAddItem}
                onNewProject={handleNewProject}
              />
              {fullBleed ? (
                <main className="flex min-w-0 flex-1 flex-col md:flex-row">{children}</main>
              ) : (
                <main className="min-w-0 flex-1 border-l bg-surface px-4 py-6 md:px-8 md:pt-12">
                  <div className="mx-auto max-w-5xl">{children}</div>
                </main>
              )}
              <div
                ref={panelSlotRef}
                className="empty:hidden lg:sticky lg:top-0 lg:h-screen lg:self-start"
              />
            </div>
            <AppCommands onNewProject={handleNewProject} />
            <AppCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
            <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
            <AddItemDialog
              open={adding}
              file={addingFile}
              onClose={() => {
                setAdding(false);
                setAddingFile(undefined);
              }}
            />
            <ExportDialog
              open={exportDialog !== undefined}
              query={exportDialog?.query}
              onClose={() => setExportDialog(undefined)}
            />
            <SmartViewDialog
              state={smartViewDialog}
              onClose={() => setSmartViewDialog(undefined)}
            />
            <ProjectDialog state={projectDialog} onClose={() => setProjectDialog(undefined)} />
            <AddFeedDialog
              open={addingFeed !== undefined}
              initialUrl={addingFeed?.url}
              onClose={() => setAddingFeed(undefined)}
            />
            <FeedDialogs state={feedDialog} onClose={() => setFeedDialog(undefined)} />
            <DeleteProjectDialog
              project={deletingProject}
              onClose={() => setDeletingProject(undefined)}
            />
          </ImportIntakeContext.Provider>
        </OverlayContext.Provider>
      </PanelSlotContext.Provider>
    </SessionContext.Provider>
  );
}
