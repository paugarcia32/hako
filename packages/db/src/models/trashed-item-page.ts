import type { TimeIdCursor } from "./time-id-cursor.js";
import type { TrashedItemRecord } from "./trashed-item-record.js";

export type TrashedItemPage = { items: TrashedItemRecord[]; next?: TimeIdCursor };
