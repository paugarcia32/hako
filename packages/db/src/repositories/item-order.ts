import { type SQL, sql } from "drizzle-orm";
import type { ItemCursor } from "../models/item-cursor.js";
import type { ItemGroupBy } from "../models/item-group-by.js";
import type { ItemListSort } from "../models/item-list-sort.js";
import { itemStatuses } from "../models/item-status.js";
import { itemTypes } from "../models/item-type.js";
import type { SortColumn } from "../models/sort-column.js";
import { items, projects } from "../schema/items.js";
import { rankOf } from "../schema/rank-of.js";

export function groupColumns(groupBy: ItemGroupBy): SortColumn[] {
  switch (groupBy) {
    case "none":
      return [];
    case "status":
      return [{ expr: rankOf(sql`${items.status}`, itemStatuses), dir: "asc" }];
    case "type":
      return [{ expr: rankOf(sql`${items.type}`, itemTypes), dir: "asc" }];
    case "project":
      return [
        { expr: sql`(${items.projectId} IS NULL)`, dir: "asc" },
        { expr: sql`coalesce(lower(${projects.name}), '')`, dir: "asc" },
      ];
  }
}

function sortColumns(sort: ItemListSort): SortColumn[] {
  switch (sort) {
    case "newest":
      return [
        { expr: sql`${items.createdAt}`, dir: "desc" },
        { expr: sql`${items.id}`, dir: "desc" },
      ];
    case "oldest":
      return [
        { expr: sql`${items.createdAt}`, dir: "asc" },
        { expr: sql`${items.id}`, dir: "asc" },
      ];
    case "title":
      return [
        { expr: sql`lower(${items.title})`, dir: "asc" },
        { expr: sql`${items.id}`, dir: "asc" },
      ];
  }
}

export function listColumns(sort: ItemListSort, groupBy: ItemGroupBy): SortColumn[] {
  return [...groupColumns(groupBy), ...sortColumns(sort)];
}

export function itemCursorLength(sort: ItemListSort, groupBy: ItemGroupBy): number {
  return listColumns(sort, groupBy).length;
}

export function orderBy(columns: SortColumn[]): SQL {
  return sql.join(
    columns.map(({ expr, dir }) => (dir === "asc" ? sql`${expr} ASC` : sql`${expr} DESC`)),
    sql`, `,
  );
}

export function cursorKey(columns: SortColumn[]): SQL<string> {
  return sql<string>`json_array(${sql.join(
    columns.map((c) => c.expr),
    sql`, `,
  )})`;
}

function rowAfter(columns: SortColumn[], cursor: ItemCursor): SQL {
  const row = sql.join(
    columns.map((c) => c.expr),
    sql`, `,
  );
  const values = sql.join(
    cursor.map((v) => sql`${v}`),
    sql`, `,
  );
  return columns[0]?.dir === "asc" ? sql`(${row}) > (${values})` : sql`(${row}) < (${values})`;
}

// Rows strictly after the cursor in the order given by the columns.
export function afterCursor(columns: SortColumn[], cursor: ItemCursor): SQL | undefined {
  if (columns.length === 0 || cursor.length !== columns.length) return undefined;
  const [column, ...rest] = columns;
  const [value, ...restValues] = cursor;
  if (!column || value === undefined) return undefined;
  if (columns.every((c) => c.dir === column.dir)) return rowAfter(columns, cursor);
  const beyond =
    column.dir === "asc" ? sql`${column.expr} > ${value}` : sql`${column.expr} < ${value}`;
  return sql`(${beyond} OR (${column.expr} = ${value} AND ${afterCursor(rest, restValues)}))`;
}

export function parseCursorKey(json: string): ItemCursor {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((v): v is string | number => typeof v === "string" || typeof v === "number");
}
