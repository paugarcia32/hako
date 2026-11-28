import type { DeletionKind } from "./deletion-kind.js";

export type DeletionRecord = {
  id: string;
  kind: DeletionKind;
  actor: string;
  operationId: string;
  projectId?: string;
  createdAt: Date;
};
