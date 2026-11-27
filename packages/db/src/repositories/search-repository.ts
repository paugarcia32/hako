import { and, desc, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import { userNoteAuthor } from "../models/note-author.js";
import type { SearchRepository } from "../models/search-repository.js";
import type { SearchSnippet } from "../models/search-snippet.js";
import { items, projects } from "../schema/items.js";
import { ftsMatch } from "./fts-match.js";
import { inIds } from "./in-ids.js";
import { itemFilterConditions } from "./item-filter-condition.js";
import { groupColumns, orderBy } from "./item-order.js";
import { liveItems } from "./live-items.js";
import { matchEnd, matchStart, parseSnippet } from "./parse-snippet.js";
import { textMatchConditions } from "./text-match.js";

const snippetsPerItem = 2;
const snippetTokens = 32;
const itemFieldsBoost = 2;
// Only the best-scored matches feed the ranking. Every match still passes the WHERE (through
// `textMatchConditions`), but past these an item is ranked by date alone.
const scoredMatches = 1000;

// bm25's IDF is near zero for words in half the titles (and in tiny libraries), so title
// matches are ranked first explicitly: more query words in the title, higher the item.
function titleMatchCount(each: string[]): SQL {
  const hits = each.map(
    (term) =>
      sql`(${items.id} IN (SELECT item_id FROM items_fts WHERE items_fts MATCH ${`title : ${term}`}))`,
  );
  return sql.join(hits, sql` + `);
}

export function createSearchRepository(db: DbExecutor): SearchRepository {
  return {
    searchItemIds(query) {
      const match = ftsMatch(query.text);
      const textConditions = textMatchConditions(query.text);
      if (!match || !textConditions) return [];
      const where = and(liveItems, ...textConditions, itemFilterConditions(db, query.filters));
      const groups = groupColumns(query.groupBy);
      const groupOrder = groups.length > 0 ? sql`${orderBy(groups)}, ` : sql``;
      return db
        .all<{ id: string }>(
          sql`WITH
            item_hits AS MATERIALIZED (
              SELECT item_id, bm25(items_fts, 0.0, 10.0, 3.0, 2.0, 1.0) AS score
              FROM items_fts WHERE items_fts MATCH ${match.any}
              ORDER BY score LIMIT ${scoredMatches}
            ),
            chunk_scores AS MATERIALIZED (
              SELECT rowid AS chunk_id, bm25(chunks_fts, 1.0, 2.0) AS score
              FROM chunks_fts WHERE chunks_fts MATCH ${match.any}
              ORDER BY score LIMIT ${scoredMatches}
            ),
            chunk_hits AS (
              SELECT c.item_id, min(s.score) AS score
              FROM chunk_scores s JOIN chunks c ON c.id = s.chunk_id
              GROUP BY c.item_id
            )
          SELECT ${items.id} AS id FROM ${items}
          LEFT JOIN item_hits ON item_hits.item_id = ${items.id}
          LEFT JOIN chunk_hits ON chunk_hits.item_id = ${items.id}
          LEFT JOIN ${projects} ON ${projects.id} = ${items.projectId}
          WHERE ${where}
          ORDER BY ${groupOrder}${titleMatchCount(match.each)} DESC,
            coalesce(item_hits.score, 0) * ${itemFieldsBoost} + coalesce(chunk_hits.score, 0),
            ${desc(items.createdAt)}, ${desc(items.id)}
          LIMIT ${query.limit} OFFSET ${query.offset}`,
        )
        .map((row) => row.id);
    },

    snippets(itemIds, text) {
      const byItem = new Map<string, SearchSnippet[]>();
      const match = ftsMatch(text);
      if (!match || itemIds.length === 0) return byItem;
      const rows = db.all<{
        itemId: string;
        headingPath: string | null;
        page: number | null;
        position: number;
        startSeconds: number | null;
        snippet: string;
        noteAuthor: string | null;
        noteAuthorName: string | null;
      }>(
        sql`WITH
            scored AS MATERIALIZED (
              SELECT rowid AS chunk_id, bm25(chunks_fts, 1.0, 2.0) AS score,
                snippet(chunks_fts, 0, ${matchStart}, ${matchEnd}, '…', ${snippetTokens}) AS snippet
              FROM chunks_fts WHERE chunks_fts MATCH ${match.any}
            )
          SELECT item_id AS itemId, heading_path AS headingPath, page, position, start_seconds AS startSeconds, snippet,
            note_author AS noteAuthor, note_author_name AS noteAuthorName FROM (
            SELECT c.item_id, c.heading_path, c.page, c.position, c.start_seconds, s.snippet,
              n.author AS note_author, n.author_name AS note_author_name,
              row_number() OVER (PARTITION BY c.item_id ORDER BY s.score, c.position) AS rank
            FROM scored s
            JOIN chunks c ON c.id = s.chunk_id
            LEFT JOIN notes n ON n.id = c.note_id
            WHERE ${inIds(sql`c.item_id`, itemIds)}
          )
          WHERE rank <= ${snippetsPerItem}
          ORDER BY item_id, rank`,
      );
      for (const row of rows) {
        const snippet: SearchSnippet = parseSnippet(row.snippet);
        if (row.headingPath !== null) snippet.headingPath = row.headingPath;
        if (row.page !== null) snippet.page = row.page;
        if (row.startSeconds !== null) snippet.time = row.startSeconds;
        // Content chunks come first and are numbered from 0, so their paragraph is `position + 1`.
        else if (row.noteAuthor === null && row.page === null) snippet.paragraph = row.position + 1;
        if (row.noteAuthor !== null) {
          snippet.note = { author: row.noteAuthor === userNoteAuthor ? "user" : "agent" };
          if (row.noteAuthorName !== null) snippet.note.authorName = row.noteAuthorName;
        }
        byItem.set(row.itemId, [...(byItem.get(row.itemId) ?? []), snippet]);
      }
      return byItem;
    },
  };
}
