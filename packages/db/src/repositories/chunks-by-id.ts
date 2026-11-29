import { sql } from "drizzle-orm";

// Forced: the planner prefers the rowid, which loads each chunk's text to read its item.
export const chunksById = sql.raw("chunks c INDEXED BY chunks_id_item_idx");
