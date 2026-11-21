import type { ProjectSummary } from "@hako/schemas";
import type { FeedDialogState } from "./feed-dialog-state.js";
import type { ProjectDialogState } from "./project-dialog-state.js";
import type { SmartViewDialogState } from "./smart-view-dialog-state.js";

export type OverlayState = {
  openPalette(): void;
  openShortcuts(): void;
  openAddItem(): void;
  openImport(file?: File): void;
  openExport(query?: string): void;
  openNewSmartView(query?: string): void;
  openSmartViewDialog(state: SmartViewDialogState): void;
  openProjectDialog(state: ProjectDialogState): void;
  openDeleteProject(project: ProjectSummary): void;
  openAddFeed(url?: string): void;
  openFeedDialog(state: FeedDialogState): void;
};
