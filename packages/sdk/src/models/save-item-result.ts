import type { ItemSummary } from "@hako/schemas";

export type SaveItemResult = { item: ItemSummary; created: boolean; restoredFromTrash: boolean };
