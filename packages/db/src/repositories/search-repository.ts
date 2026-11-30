import { and, desc, type SQL, sql } from "drizzle-orm";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import { userNoteAuthor } from "../models/note-author.js";
import type { SearchRepository } from "../models/search-repository.js";
import type { SearchSnippet } from "../models/search-snippet.js";
import type { WeightedTerm } from "../models/weighted-term.js";
import { items, itemTags, projects } from "../schema/items.js";
import { chunksById } from "./chunks-by-id.js";
import { ftsMatch, quote } from "./fts-match.js";
import { inIds } from "./in-ids.js";
import { itemFilterConditions } from "./item-filter-condition.js";
import { groupColumns, orderBy } from "./item-order.js";
import { ownedByRow, withOwner } from "./library-scope.js";
import { liveItems } from "./live-items.js";
import { matchEnd, matchStart, parseSnippet } from "./parse-snippet.js";

const snippetsPerItem = 2;
const snippetTokens = 32;
const itemFieldsBoost = 2;
const sharedTagWeight = 0.5;
const sameProjectWeight = 0.25;

const termName = (prefix: string, i: number) => sql.raw(`term_${i}_${prefix}`);

function unionAll(count: number, part: (i: number) => SQL): SQL {
  return sql.join(
    Array.from({ length: count }, (_, i) => part(i)),
    sql` UNION ALL `,
  );
}

function termCtes(each: string[]): SQL {
  return sql.join(
    each.map(
      (term, i) => sql`${termName("items", i)} AS MATERIALIZED (
        SELECT item_id, bm25(items_fts, 0.0, 10.0, 3.0, 2.0, 1.0) AS score
        FROM items_fts WHERE items_fts MATCH ${term}
      ),
      ${termName("chunks", i)} AS MATERIALIZED (
        SELECT c.item_id, c.id AS chunk_id, bm25(chunks_fts, 1.0, 2.0) AS score
        FROM chunks_fts JOIN ${chunksById} ON c.id = chunks_fts.rowid
        WHERE chunks_fts MATCH ${term}
      )`,
    ),
    sql`, `,
  );
}

// bm25 of terms joined by OR is the sum of each term's bm25, so scores are added up per term.
function searchSql(each: string[]): SQL {
  const count = each.length;
  const chunkRows =
    count === 1
      ? sql`SELECT item_id, 0, 0, NULL, score FROM term_0_chunks`
      : sql`${unionAll(count, (i) => sql`SELECT DISTINCT item_id, ${i}, 0, NULL, NULL FROM ${termName("chunks", i)}`)}
        UNION ALL SELECT item_id, NULL, 0, NULL, min(score) FROM (
          SELECT item_id, sum(score) AS score
          FROM (${unionAll(count, (i) => sql`SELECT item_id, chunk_id, score FROM ${termName("chunks", i)}`)})
          GROUP BY chunk_id
        ) GROUP BY item_id`;
  const titleRows = unionAll(
    count,
    (i) =>
      sql`SELECT item_id, NULL, 1, NULL, NULL FROM items_fts WHERE items_fts MATCH ${`title : ${each[i]}`}`,
  );
  const matchedTerms = sql.join(
    each.map((_, i) => sql`max(term = ${i})`),
    sql` + `,
  );
  return sql`WITH
    ${termCtes(each)},
    scores AS MATERIALIZED (
      SELECT item_id, sum(title) AS title_hits,
        sum(item_score) AS item_score, min(chunk_score) AS chunk_score
      FROM (
        ${unionAll(count, (i) => sql`SELECT item_id, ${i} AS term, 0 AS title, score AS item_score, NULL AS chunk_score FROM ${termName("items", i)}`)}
        UNION ALL ${chunkRows}
        UNION ALL ${titleRows}
      )
      GROUP BY item_id
      HAVING ${matchedTerms} = ${count}
    )`;
}

// A word counts by the share of the item's chunks that have it (1 in its fields), so a long text
// that mentions every word once doesn't beat a short one about them.
function relatedSql(terms: WeightedTerm[], minTerms: number): SQL {
  const count = terms.length;
  return sql`WITH
    ${termCtes(terms.map(({ term }) => quote(term)))},
    hits AS MATERIALIZED (
      SELECT item_id, term, max(in_fields) AS in_fields, sum(chunks) AS chunks FROM (
        ${unionAll(count, (i) => sql`SELECT item_id, ${i} AS term, 1 AS in_fields, 0 AS chunks FROM ${termName("items", i)}`)}
        UNION ALL
        ${unionAll(count, (i) => sql`SELECT item_id, ${i}, 0, count(*) FROM ${termName("chunks", i)} GROUP BY item_id`)}
      )
      GROUP BY item_id, term
    ),
    candidates AS MATERIALIZED (
      SELECT item_id, max((SELECT count(*) FROM chunks WHERE chunks.item_id = hits.item_id), 1) AS size
      FROM hits GROUP BY item_id HAVING count(*) >= ${minTerms}
    ),
    scores AS MATERIALIZED (
      SELECT h.item_id, sum(w.value * max(h.in_fields, h.chunks * 1.0 / c.size)) AS score
      FROM hits h
      JOIN candidates c ON c.item_id = h.item_id
      JOIN json_each(${JSON.stringify(terms.map(({ weight }) => weight))}) w ON w.key = h.term
      GROUP BY h.item_id
    )`;
}

export function createSearchRepository(db: DbExecutor, scope: LibraryScope): SearchRepository {
  // TODO(search-per-library): FTS matches every library, and the owner filters them afterwards.
  const live = withOwner(liveItems, scope, items.userId);
  // Related items start from their matches: the owner must not pick the index and read the whole library.
  const liveRow = and(liveItems, ownedByRow(scope, items.userId));

  return {
    searchItemIds(query) {
      const match = ftsMatch(query.text);
      if (!match) return [];
      const groups = groupColumns(query.groupBy);
      const groupOrder = groups.length > 0 ? sql`${orderBy(groups)}, ` : sql``;
      return db
        .all<{ id: string }>(
          sql`${searchSql(match.each)}
          SELECT ${items.id} AS id FROM scores
          JOIN ${items} ON ${items.id} = scores.item_id
          LEFT JOIN ${projects} ON ${projects.id} = ${items.projectId}
          WHERE ${and(live, itemFilterConditions(db, query.filters))}
          ORDER BY ${groupOrder}scores.title_hits DESC,
            coalesce(scores.item_score, 0) * ${itemFieldsBoost} + coalesce(scores.chunk_score, 0),
            ${desc(items.createdAt)}, ${desc(items.id)}
          LIMIT ${query.limit} OFFSET ${query.offset}`,
        )
        .map((row) => row.id);
    },

    documentCount() {
      const row = db.get<{ documents: number }>(
        sql`SELECT (SELECT count(*) FROM chunks) + (SELECT count(*) FROM ${items}) AS documents`,
      );
      return row?.documents ?? 0;
    },

    termDocuments(terms, upTo) {
      if (terms.length === 0) return new Map();
      const capped = (table: string, term: string) =>
        sql`(SELECT count(*) FROM (SELECT rowid FROM ${sql.raw(table)}
          WHERE ${sql.raw(table)} MATCH ${quote(term)} LIMIT ${Math.floor(upTo) + 1}))`;
      const rows = db.all<{ term: string; documents: number }>(
        sql.join(
          terms.map(
            (term) =>
              sql`SELECT ${term} AS term, ${capped("chunks_fts", term)} + ${capped("items_fts", term)} AS documents`,
          ),
          sql` UNION ALL `,
        ),
      );
      return new Map(rows.map((row) => [row.term, row.documents]));
    },

    relatedItemIds({ itemId, terms, minTerms, limit }) {
      const sharedTags = sql`(SELECT count(*) FROM ${itemTags} AS shared
        WHERE shared.item_id = ${items.id}
          AND shared.tag_id IN (SELECT tag_id FROM ${itemTags} WHERE item_id = ${itemId}))`;
      const sameProject = sql`(${items.projectId} IS NOT NULL
        AND ${items.projectId} = (SELECT project_id FROM ${items} WHERE id = ${itemId}))`;
      const byText =
        terms.length === 0
          ? []
          : db
              .all<{ id: string }>(
                sql`${relatedSql(terms, minTerms)}
                SELECT ${items.id} AS id FROM scores
                JOIN ${items} ON ${items.id} = scores.item_id
                WHERE ${liveRow} AND ${items.id} <> ${itemId}
                ORDER BY scores.score
                    * (1 + ${sharedTagWeight} * ${sharedTags} + ${sameProjectWeight} * ${sameProject}) DESC,
                  ${desc(items.createdAt)}, ${desc(items.id)}
                LIMIT ${limit}`,
              )
              .map((row) => row.id);
      if (byText.length >= limit) return byText;
      const byTags = db
        .all<{ id: string }>(
          sql`SELECT ${items.id} AS id FROM ${itemTags} AS source
          JOIN ${itemTags} AS other ON other.tag_id = source.tag_id
          JOIN ${items} ON ${items.id} = other.item_id
          WHERE source.item_id = ${itemId} AND ${liveRow} AND ${items.id} <> ${itemId}
            AND NOT ${inIds(items.id, byText)}
          GROUP BY ${items.id}
          ORDER BY count(*) DESC, ${desc(items.createdAt)}, ${desc(items.id)}
          LIMIT ${limit - byText.length}`,
        )
        .map((row) => row.id);
      return [...byText, ...byTags];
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
