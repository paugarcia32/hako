import type { ProjectSummary } from "@hako/schemas";
import { Drawer, IconButton, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useMatches, useNavigate, useParams } from "@tanstack/react-router";
import { type MouseEvent, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import {
  ImportIntakeContext,
  OverlayContext,
  PanelSlotContext,
  SessionContext,
  UploadsContext,
  useCommand,
  useShortcut,
} from "../../lib/app-context.js";
import { planDrop, skippedMessage } from "../../lib/drop-plan.js";
import { errorMessage } from "../../lib/error-message.js";
import { formatKeys } from "../../lib/format-keys.js";
import { readSidebarHidden, storeSidebarHidden } from "../../lib/sidebar-preference.js";
import { uploadTarget } from "../../lib/upload-target.js";
import { useMediaQuery } from "../../lib/use-media-query.js";
import type { ExportDialogState } from "../../models/export-dialog-state.js";
import type { FeedDialogState } from "../../models/feed-dialog-state.js";
import type { ProjectDialogState } from "../../models/project-dialog-state.js";
import type { SignedInSession } from "../../models/signed-in-session.js";
import type { SmartViewDialogState } from "../../models/smart-view-dialog-state.js";
import { healthQuery, projectsQuery } from "../../queries/library-queries.js";
import { useSaveLink } from "../../queries/use-save-link.js";
import { ExportDialog } from "../exports/export-dialog.js";
import { AddFeedDialog } from "../feeds/add-feed-dialog.js";
import { FeedDialogs } from "../feeds/feed-dialogs.js";
import { DropOverlay } from "../files/drop-overlay.js";
import { AddItemDialog } from "../items/add-item-dialog.js";
import { DeleteProjectDialog } from "../projects/delete-project-dialog.js";
import { ProjectDialog } from "../projects/project-dialog.js";
import { SmartViewDialog } from "../search/smart-view-dialog.js";
import { AppCommandPalette } from "./app-command-palette.js";
import { AppCommands } from "./app-commands.js";
import { MobileTopBar } from "./mobile-top-bar.js";
import { ShortcutsDialog } from "./shortcuts-dialog.js";
import { Sidebar } from "./sidebar.js";
import { useFileIntake } from "./use-file-intake.js";
import { useUploadQueue } from "./use-upload-queue.js";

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
  const [sidebarHidden, setSidebarHidden] = useState(readSidebarHidden);
  const toggleSidebar = useCallback(() => setSidebarHidden((hidden) => !hidden), []);
  const wide = useMediaQuery("(min-width: 48rem)");
  // TODO(drawer-back): the back gesture should only close the menu, not also navigate back.
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const closeMenuOnLink = (event: MouseEvent<HTMLElement>) => {
    if (event.target instanceof Element && event.target.closest("a")) closeMenu();
  };

  useEffect(() => storeSidebarHidden(sidebarHidden), [sidebarHidden]);
  useShortcut("mod+b", "Toggle sidebar", toggleSidebar);
  useCommand({
    id: "toggle-sidebar",
    group: "Actions",
    label: sidebarHidden ? "Show sidebar" : "Hide sidebar",
    icon: "sidebar",
    keys: "mod+b",
    run: toggleSidebar,
  });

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
  // Kept mounted while the menu is closed: it refreshes lists when fetches finish and registers commands.
  const menuSidebar = (
    <Sidebar
      session={session}
      placement="drawer"
      hidden={false}
      onHide={closeMenu}
      onSearch={() => {
        closeMenu();
        setPaletteOpen(true);
      }}
      onAddItem={() => {
        closeMenu();
        overlays.openAddItem();
      }}
      onNewProject={() => {
        closeMenu();
        handleNewProject();
      }}
    />
  );
  const handleFile = useCallback((file: File) => {
    setAddingFile(file);
    setAdding(true);
  }, []);
  const handleImportFile = overlays.openImport;
  const handleUnsupported = useCallback(
    () => toast.show({ message: "Hako can't read this kind of file", tone: "danger" }),
    [toast],
  );
  const saveLink = useSaveLink();
  const params = useParams({ strict: false });
  const pathname = useLocation({ select: (location) => location.pathname });
  const projects = useQuery(projectsQuery);
  const health = useQuery(healthQuery);
  const maxFileMb = health.data?.maxFileMb ?? 50;
  const target = uploadTarget(params, projects.data);
  const uploads = useUploadQueue();
  const handleLink = (url: string) =>
    void saveLink({
      url,
      ...(target.projectId && { projectId: target.projectId }),
      ...(target.tags && { tags: target.tags }),
    }).catch((err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" }));
  const handleDropFiles = (files: File[]) => {
    const plan = planDrop(files, maxFileMb);
    if (plan.importFile) handleImportFile(plan.importFile);
    if (plan.uploads.length > 0) uploads.start(plan.uploads, target, pathname);
    if (plan.skipped.length > 0) {
      toast.show({ message: skippedMessage(plan.skipped, maxFileMb), tone: "danger" });
    }
  };
  useFileIntake({
    onDropFiles: handleDropFiles,
    onFile: handleFile,
    onImportFile: handleImportFile,
    onUnsupported: handleUnsupported,
    onLink: handleLink,
  });

  return (
    <SessionContext.Provider value={session}>
      <PanelSlotContext.Provider value={panelSlot}>
        <OverlayContext.Provider value={overlays}>
          <ImportIntakeContext.Provider value={importIntake}>
            <UploadsContext.Provider value={uploads.api}>
              <div className="flex min-h-screen flex-col bg-app text-primary md:flex-row">
                {wide ? (
                  <>
                    <Sidebar
                      session={session}
                      placement="column"
                      hidden={sidebarHidden}
                      onHide={toggleSidebar}
                      onSearch={() => setPaletteOpen(true)}
                      onAddItem={overlays.openAddItem}
                      onNewProject={handleNewProject}
                    />
                    <DropOverlay
                      target={target.label}
                      maxFileMb={maxFileMb}
                      sidebarShown={!sidebarHidden}
                    />
                    {sidebarHidden && (
                      <div className="fixed top-3 left-3 z-10 animate-fade-in">
                        <IconButton
                          icon="sidebar"
                          label="Show sidebar"
                          aria-controls="sidebar"
                          aria-expanded={false}
                          kbd={formatKeys("mod+b")}
                          onClick={toggleSidebar}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <MobileTopBar
                      onMenu={() => setMenuOpen(true)}
                      onSearch={() => setPaletteOpen(true)}
                      onAddItem={overlays.openAddItem}
                    />
                    <Drawer open={menuOpen} onOpenChange={setMenuOpen} title="Menu">
                      <div className="contents" onClickCapture={closeMenuOnLink}>
                        {menuOpen && menuSidebar}
                      </div>
                    </Drawer>
                    {!menuOpen && <div hidden>{menuSidebar}</div>}
                  </>
                )}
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
                target={target}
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
            </UploadsContext.Provider>
          </ImportIntakeContext.Provider>
        </OverlayContext.Provider>
      </PanelSlotContext.Provider>
    </SessionContext.Provider>
  );
}
