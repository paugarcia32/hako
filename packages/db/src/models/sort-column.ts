import type { SQL } from "drizzle-orm";

export type SortColumn = { expr: SQL; dir: "asc" | "desc" };
