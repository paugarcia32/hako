import type { TagSummary } from "@hako/schemas";

export type MergeDialogState = { sources: TagSummary[]; target?: TagSummary };
