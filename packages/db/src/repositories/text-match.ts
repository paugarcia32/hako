import type { SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";
import type { SearchText } from "../models/search-text.js";
import { items } from "../schema/items.js";
import { chunksById } from "./chunks-by-id.js";
import { ftsMatch } from "./fts-match.js";

export function termMatches(term: string): SQL {
  return sql`SELECT item_id FROM items_fts WHERE items_fts MATCH ${term}
    UNION SELECT c.item_id FROM chunks_fts JOIN ${chunksById} ON c.id = chunks_fts.rowid
      WHERE chunks_fts MATCH ${term}`;
}

export function textMatchConditions(text: SearchText): SQL[] | undefined {
  return ftsMatch(text)?.each.map((term) => sql`${items.id} IN (${termMatches(term)})`);
}
