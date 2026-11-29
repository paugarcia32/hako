import { and, desc, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import { userNoteAuthor } from "../models/note-author.js";
import type { SearchRepository } from "../models/search-repository.js";
import type { SearchSnippet } from "../models/search-snippet.js";
import { items, projects } from "../schema/items.js";
import { chunksById } from "./chunks-by-id.js";
import { ftsMatch } from "./fts-match.js";
import { inIds } from "./in-ids.js";
import { itemFilterConditions } from "./item-filter-condition.js";
import { groupColumns, orderBy } from "./item-order.js";
import { liveItems } from "./live-items.js";
import { matchEnd, matchStart, parseSnippet } from "./parse-snippet.js";

const snippetsPerItem = 2;
const snippetTokens = 32;
const itemFieldsBoost = 2;
// bm25 of terms joined by OR is the sum of each term's bm25, so scores are added up per term.
function searchSql(each: string[]): SQL {
  const name = (prefix: string, i: number) => sql.raw(`term_${i}_${prefix}`);
  const unionAll = (part: (i: number) => SQL) =>
    sql.join(
      each.map((_, i) => part(i)),
      sql` UNION ALL `,
    );
  const terms = each.map(
    (term, i) => sql`${name("items", i)} AS MATERIALIZED (
        SELECT item_id, bm25(items_fts, 0.0, 10.0, 3.0, 2.0, 1.0) AS score
        FROM items_fts WHERE items_fts MATCH ${term}
      ),
      ${name("chunks", i)} AS MATERIALIZED (
        SELECT c.item_id, c.id AS chunk_id, bm25(chunks_fts, 1.0, 2.0) AS score
        FROM chunks_fts JOIN ${chunksById} ON c.id = chunks_fts.rowid
        WHERE chunks_fts MATCH ${term}
      )`,
  );
  const matched = sql.join(
    each.map(
      (_, i) =>
        // In its own subquery: UNION and INTERSECT share one precedence, left to right.
        sql`SELECT item_id FROM (SELECT item_id FROM ${name("items", i)} UNION SELECT item_id FROM ${name("chunks", i)})`,
    ),
    sql` INTERSECT `,
  );
  const titles = unionAll(
    (i) => sql`SELECT item_id FROM items_fts WHERE items_fts MATCH ${`title : ${each[i]}`}`,
  );
  return sql`WITH
    ${sql.join(terms, sql`, `)},
    matched AS MATERIALIZED (${matched}),
    item_scores AS MATERIALIZED (
      SELECT item_id, sum(score) AS score
      FROM (${unionAll((i) => sql`SELECT item_id, score FROM ${name("items", i)}`)})
      GROUP BY item_id
    ),
    chunk_scores AS MATERIALIZED (
      ${
        each.length === 1
          ? sql`SELECT item_id, min(score) AS score FROM term_0_chunks GROUP BY item_id`
          : sql`SELECT item_id, min(score) AS score FROM (
              SELECT item_id, sum(score) AS score
              FROM (${unionAll((i) => sql`SELECT item_id, chunk_id, score FROM ${name("chunks", i)}`)})
              GROUP BY chunk_id
            ) GROUP BY item_id`
      }
    ),
    title_hits AS MATERIALIZED (
      SELECT item_id, count(*) AS n FROM (${titles}) GROUP BY item_id
    )`;
}

export function createSearchRepository(db: DbExecutor): SearchRepository {
  return {
    searchItemIds(query) {
      const match = ftsMatch(query.text);
      if (!match) return [];
      const groups = groupColumns(query.groupBy);
      const groupOrder = groups.length > 0 ? sql`${orderBy(groups)}, ` : sql``;
      return db
        .all<{ id: string }>(
          sql`${searchSql(match.each)}
          SELECT ${items.id} AS id FROM matched
          JOIN ${items} ON ${items.id} = matched.item_id
          LEFT JOIN title_hits ON title_hits.item_id = ${items.id}
          LEFT JOIN item_scores ON item_scores.item_id = ${items.id}
          LEFT JOIN chunk_scores ON chunk_scores.item_id = ${items.id}
          LEFT JOIN ${projects} ON ${projects.id} = ${items.projectId}
          WHERE ${and(liveItems, itemFilterConditions(db, query.filters))}
          ORDER BY ${groupOrder}coalesce(title_hits.n, 0) DESC,
            coalesce(item_scores.score, 0) * ${itemFieldsBoost} + coalesce(chunk_scores.score, 0),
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
