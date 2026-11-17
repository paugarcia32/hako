import type { RunResult } from "better-sqlite3";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { Schema } from "./db.js";

// Both the root database and a transaction, so repositories can run inside either.
export type DbExecutor = BaseSQLiteDatabase<"sync", RunResult, Schema>;
