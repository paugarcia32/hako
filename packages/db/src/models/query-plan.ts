// One statement a repository ran, with the lines of its `EXPLAIN QUERY PLAN`.
export type QueryPlan = { sql: string; plan: string[] };
