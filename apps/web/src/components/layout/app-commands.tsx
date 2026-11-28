import type { ProjectSummary, SmartView } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useCommand, useOverlays, useShortcut, useTheme } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { exportViewQuery } from "../../lib/export-view-query.js";
import { hako } from "../../lib/hako-client.js";
import type { AppCommand } from "../../models/app-command.js";
import type { ThemeChoice } from "../../models/theme-choice.js";
import { projectsQuery, smartViewsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { useOperationToast } from "../../queries/use-operation-toast.js";

type Props = { onNewProject(): void };
type ThemeProps = { choice: ThemeChoice; label: string; icon: "sun" | "moon" | "monitor" };
type ProjectProps = { project: ProjectSummary };
type ExportViewProps = { query: string };
type SmartViewProps = { view: SmartView };
type GoToProps = Omit<AppCommand, "group" | "hint"> & { keys: string; shortcutLabel: string };

function GoToCommand({ shortcutLabel, ...command }: GoToProps) {
  useShortcut(command.keys, shortcutLabel, command.run);
  useCommand({ ...command, group: "Go to" });
  return null;
}

function ThemeCommand({ choice, label, icon }: ThemeProps) {
  const theme = useTheme();
  useCommand({
    id: `theme-${choice}`,
    group: "Theme",
    label,
    icon,
    ...(theme.choice === choice && { hint: "Current" }),
    run: () => theme.setChoice(choice),
  });
  return null;
}

function ExportViewCommand({ query }: ExportViewProps) {
  const overlays = useOverlays();
  useCommand({
    id: "export-view",
    group: "Actions",
    label: "Export this view…",
    icon: "download",
    run: () => overlays.openExport(query),
  });
  return null;
}

function ProjectCommand({ project }: ProjectProps) {
  const navigate = useNavigate();
  useCommand({
    id: `project-${project.id}`,
    group: "Projects",
    label: `Go to ${project.name}`,
    icon: project.icon === "dot" ? "folder" : project.icon,
    run: () => void navigate({ to: "/projects/$projectId", params: { projectId: project.id } }),
  });
  return null;
}

function SmartViewCommand({ view }: SmartViewProps) {
  const navigate = useNavigate();
  useCommand({
    id: `smart-view-${view.id}`,
    group: "Smart views",
    label: `Go to ${view.name}`,
    icon: view.icon,
    run: () => void navigate({ to: "/views/$viewId", params: { viewId: view.id } }),
  });
  return null;
}

export function AppCommands({ onNewProject }: Props) {
  const navigate = useNavigate();
  const overlays = useOverlays();
  const projects = useQuery(projectsQuery);
  const smartViews = useQuery(smartViewsQuery);
  const pathname = useLocation({ select: (location) => location.pathname });
  const { viewId } = useParams({ strict: false });
  const { q } = useSearch({ strict: false });
  const viewQuery = exportViewQuery(
    pathname,
    q,
    smartViews.data?.find((view) => view.id === viewId)?.query,
  );
  const operations = useOperationToast();
  const undoLast = () => void operations.undoLast();
  const toast = useToast();
  const markAllFeedsRead = useLibraryMutation(
    (before: string, mutation) => hako.feedEntries.markAllRead(before, undefined, mutation),
    {},
  );
  const showError = (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" });

  useShortcut("a", "Add item", overlays.openAddItem);
  useShortcut("mod+z", "Undo last action", undoLast);
  useShortcut("mod+k", "Command palette", overlays.openPalette, true);
  useShortcut("?", "Keyboard shortcuts", overlays.openShortcuts);

  useCommand({
    id: "add-item",
    group: "Actions",
    label: "Add item",
    icon: "plus",
    keys: "a",
    run: overlays.openAddItem,
  });
  useCommand({
    id: "import-bookmarks",
    group: "Actions",
    label: "Import bookmarks…",
    icon: "upload",
    run: () => overlays.openImport(),
  });
  useCommand({
    id: "export-library",
    group: "Actions",
    label: "Export library…",
    icon: "download",
    run: () => overlays.openExport(),
  });
  useCommand({
    id: "new-project",
    group: "Actions",
    label: "New project…",
    icon: "folder",
    run: onNewProject,
  });
  useCommand({
    id: "new-smart-view",
    group: "Actions",
    label: "New smart view…",
    icon: "filter",
    run: () => overlays.openNewSmartView(),
  });
  useCommand({
    id: "new-tag",
    group: "Actions",
    label: "New tag…",
    icon: "tag",
    run: () => void navigate({ to: "/tags", search: { create: true } }),
  });
  useCommand({
    id: "review-duplicate-tags",
    group: "Actions",
    label: "Review duplicate tags…",
    icon: "sparkle",
    run: () => void navigate({ to: "/tags", search: { review: true } }),
  });
  useCommand({
    id: "undo",
    group: "Actions",
    label: "Undo last action",
    icon: "undo",
    keys: "mod+z",
    run: undoLast,
  });
  useCommand({
    id: "empty-trash",
    group: "Actions",
    label: "Empty trash…",
    icon: "trash",
    run: () => void navigate({ to: "/trash", search: { confirm: "empty" } }),
  });
  useCommand({
    id: "change-password",
    group: "Account",
    label: "Change password…",
    icon: "key",
    run: () => void navigate({ to: "/settings/profile" }),
  });
  useCommand({
    id: "active-sessions",
    group: "Account",
    label: "Active sessions",
    icon: "user",
    run: () => void navigate({ to: "/settings/profile" }),
  });
  useCommand({
    id: "add-feed",
    group: "Actions",
    label: "Add feed…",
    icon: "rss",
    run: () => overlays.openAddFeed(),
  });
  useCommand({
    id: "refresh-feeds",
    group: "Actions",
    label: "Refresh all feeds",
    icon: "refresh",
    run: () =>
      void hako.feeds
        .refreshAll()
        .then(() => toast.show({ message: "Refreshing all feeds…" }), showError),
  });
  useCommand({
    id: "mark-feeds-read",
    group: "Actions",
    label: "Mark all feeds read",
    icon: "check",
    run: () => markAllFeedsRead.mutate(new Date().toISOString(), { onError: showError }),
  });
  useCommand({
    id: "shortcuts",
    group: "Actions",
    label: "Keyboard shortcuts",
    keys: "?",
    run: overlays.openShortcuts,
  });

  return (
    <>
      <GoToCommand
        id="go-inbox"
        label="Inbox"
        shortcutLabel="Go to Inbox"
        icon="inbox"
        keys="g i"
        run={() => void navigate({ to: "/" })}
      />
      <GoToCommand
        id="go-all"
        label="All"
        shortcutLabel="Go to All"
        icon="layers"
        keys="g a"
        run={() => void navigate({ to: "/all" })}
      />
      <GoToCommand
        id="go-archive"
        label="Archive"
        shortcutLabel="Go to Archive"
        icon="archive"
        keys="g e"
        run={() => void navigate({ to: "/archived" })}
      />
      <GoToCommand
        id="go-projects"
        label="Projects"
        shortcutLabel="Go to Projects"
        icon="folder"
        keys="g p"
        run={() => void navigate({ to: "/projects" })}
      />
      <GoToCommand
        id="manage-tags"
        label="Manage tags"
        shortcutLabel="Go to Tags"
        icon="tag"
        keys="g t"
        run={() => void navigate({ to: "/tags", search: {} })}
      />
      <GoToCommand
        id="go-feeds"
        label="Feeds"
        shortcutLabel="Go to Feeds"
        icon="rss"
        keys="g f"
        run={() => void navigate({ to: "/feeds", search: {} })}
      />
      <GoToCommand
        id="go-trash"
        label="Trash"
        shortcutLabel="Go to Trash"
        icon="trash"
        keys="g d"
        run={() => void navigate({ to: "/trash", search: {} })}
      />
      <GoToCommand
        id="go-agent-activity"
        label="Agent activity"
        shortcutLabel="Go to Agent activity"
        icon="activity"
        keys="g h"
        run={() => void navigate({ to: "/settings/agent-activity" })}
      />
      <GoToCommand
        id="go-settings"
        label="Settings"
        shortcutLabel="Open settings"
        icon="settings"
        keys="mod+,"
        run={() => void navigate({ to: "/settings/profile" })}
      />
      <ThemeCommand choice="light" label="Light theme" icon="sun" />
      <ThemeCommand choice="dark" label="Dark theme" icon="moon" />
      <ThemeCommand choice="system" label="System theme" icon="monitor" />
      {viewQuery !== undefined && <ExportViewCommand query={viewQuery} />}
      {projects.data?.map((project) => (
        <ProjectCommand key={project.id} project={project} />
      ))}
      {smartViews.data?.map((view) => (
        <SmartViewCommand key={view.id} view={view} />
      ))}
    </>
  );
}
