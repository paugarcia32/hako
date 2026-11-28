import type { RunResult } from "better-sqlite3";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import type { Schema } from "./db.js";

export type DbExecutor = BaseSQLiteDatabase<"sync", RunResult, Schema>;
