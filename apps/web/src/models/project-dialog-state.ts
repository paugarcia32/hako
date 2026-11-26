import type { ProjectSummary } from "@hako/schemas";

export type ProjectDialogState =
  | { mode: "create" }
  | { mode: "edit"; project: ProjectSummary; focus?: "description" };
