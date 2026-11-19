import type { SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";
import type { SearchText } from "../models/search-text.js";
import { items } from "../schema/items.js";
import { ftsMatch } from "./fts-match.js";

function matchesTerm(term: string): SQL {
  return sql`(${items.id} IN (SELECT item_id FROM items_fts WHERE items_fts MATCH ${term})
    OR ${items.id} IN (SELECT c.item_id FROM chunks_fts JOIN chunks c ON c.id = chunks_fts.rowid
      WHERE chunks_fts MATCH ${term}))`;
}

// Undefined when the text has nothing searchable: no item can match it.
export function textMatchConditions(text: SearchText): SQL[] | undefined {
  return ftsMatch(text)?.each.map(matchesTerm);
}
