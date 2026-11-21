import type { TimeIdCursor } from "./time-id-cursor.js";

export type TrashPageQuery = { after?: TimeIdCursor; limit: number };
