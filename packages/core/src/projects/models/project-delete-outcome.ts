export type ProjectDeleteOutcome =
  | { deletionId: string; itemsUnassigned: number }
  | { deletionId: string; itemsTrashed: number };
