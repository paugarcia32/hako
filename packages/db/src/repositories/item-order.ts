import { type SQL, sql } from "drizzle-orm";
import type { ItemCursor } from "../models/item-cursor.js";
import type { ItemGroupBy } from "../models/item-group-by.js";
import type { ItemListSort } from "../models/item-list-sort.js";
import { itemStatuses } from "../models/item-status.js";
import { itemTypes } from "../models/item-type.js";
import type { SortColumn } from "../models/sort-column.js";
import { items, projects } from "../schema/items.js";

function rankOf(column: SQL, values: readonly string[]): SQL {
  const cases = values.map((value, i) => sql`WHEN ${value} THEN ${i}`);
  return sql`(CASE ${column} ${sql.join(cases, sql` `)} ELSE ${values.length} END)`;
}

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

// Rows strictly after the cursor in the order given by the columns.
export function afterCursor(columns: SortColumn[], cursor: ItemCursor): SQL | undefined {
  let condition: SQL | undefined;
  for (let i = columns.length - 1; i >= 0; i--) {
    const column = columns[i];
    const value = cursor[i];
    if (!column || value === undefined) return undefined;
    const beyond =
      column.dir === "asc" ? sql`${column.expr} > ${value}` : sql`${column.expr} < ${value}`;
    condition = condition
      ? sql`(${beyond} OR (${column.expr} = ${value} AND ${condition}))`
      : beyond;
  }
  return condition;
}

export function parseCursorKey(json: string): ItemCursor {
  const parsed: unknown = JSON.parse(json);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((v): v is string | number => typeof v === "string" || typeof v === "number");
}
