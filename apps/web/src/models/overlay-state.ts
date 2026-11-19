import type { SmartViewDialogState } from "./smart-view-dialog-state.js";

export type OverlayState = {
  openPalette(): void;
  openShortcuts(): void;
  openAddItem(): void;
  openNewSmartView(query?: string): void;
  openSmartViewDialog(state: SmartViewDialogState): void;
};
