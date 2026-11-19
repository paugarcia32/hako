import type { DeletionKind } from "./deletion-kind.js";

export type DeletionRecord = {
  id: string;
  kind: DeletionKind;
  actor: string;
  operationId: string;
  // Set for a project deletion.
  projectId?: string;
  createdAt: Date;
};
