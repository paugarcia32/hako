import type { ItemCursor, ItemGroupBy, ItemListSort } from "@hako/db";
import { itemCursorLength } from "@hako/db";
import { ValidationError } from "../errors.js";

function invalid(cursor: string) {
  return new ValidationError("invalid_cursor", "The cursor is not valid", { cursor });
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // Not JSON: the caller reports it as an invalid cursor.
    return undefined;
  }
}

export function encodeCursor(sort: ItemListSort, groupBy: ItemGroupBy, key: ItemCursor): string {
  return Buffer.from(JSON.stringify({ s: sort, g: groupBy, k: key })).toString("base64url");
}

// The cursor carries its sort and grouping, so it is rejected when they changed.
export function decodeCursor(cursor: string, sort: ItemListSort, groupBy: ItemGroupBy): ItemCursor {
  const parsed = parseJson(Buffer.from(cursor, "base64url").toString("utf8"));
  if (typeof parsed !== "object" || parsed === null) throw invalid(cursor);
  if (!("s" in parsed && "g" in parsed && "k" in parsed)) throw invalid(cursor);
  const { s, g, k } = parsed;
  if (s !== sort || g !== groupBy || !Array.isArray(k)) throw invalid(cursor);
  const key = k.filter((v): v is string | number => typeof v === "string" || typeof v === "number");
  if (key.length !== k.length || key.length !== itemCursorLength(sort, groupBy)) {
    throw invalid(cursor);
  }
  return key;
}
