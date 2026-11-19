import type { SmartView } from "@hako/schemas";

export type SmartViewDialogState =
  | { mode: "create"; query: string }
  | { mode: "edit"; view: SmartView }
  | { mode: "duplicate"; view: SmartView };
