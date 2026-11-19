import type { ItemRecord } from "./item-record.js";

export type TrashedItemRecord = ItemRecord & { deletedAt: Date; deletionId: string };
