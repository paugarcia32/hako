import { and, eq, type SQL, sql } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import type { LibraryScope } from "../models/library-scope.js";

export function ownedBy(scope: LibraryScope, column: SQLiteColumn): SQL | undefined {
  return scope.kind === "user" ? eq(column, scope.userId) : undefined;
}

// Unary `+`: the owner filters rows but can't pick the index. PRAGMA optimize samples a few hundred
// rows, so `user_id` looks selective and would win over a narrower index (a project, a status).
export function ownedByRow(scope: LibraryScope, column: SQLiteColumn): SQL | undefined {
  return scope.kind === "user" ? sql`+${column} = ${scope.userId}` : undefined;
}

export function withOwner(condition: SQL, scope: LibraryScope, column: SQLiteColumn): SQL {
  return and(condition, ownedBy(scope, column)) ?? condition;
}

export function ownerOf(scope: LibraryScope): string {
  if (scope.kind === "user") return scope.userId;
  throw new Error("A library's rows are written through its user's store");
}
