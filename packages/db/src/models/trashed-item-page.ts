import type { TrashCursor } from "./trash-cursor.js";
import type { TrashedItemRecord } from "./trashed-item-record.js";

export type TrashedItemPage = { items: TrashedItemRecord[]; next?: TrashCursor };
