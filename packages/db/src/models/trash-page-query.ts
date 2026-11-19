import type { TrashCursor } from "./trash-cursor.js";

export type TrashPageQuery = { after?: TrashCursor; limit: number };
