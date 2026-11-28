import type { Db } from "../models/db.js";
import type { QueryPlan } from "../models/query-plan.js";

export function queryPlans(db: Db, work: () => void): QueryPlan[] {
  const client = db.$client;
  const original = client.prepare.bind(client);
  const statements: string[] = [];
  client.prepare = ((source: string) => {
    statements.push(source);
    return original(source);
  }) as typeof client.prepare;
  try {
    work();
  } finally {
    client.prepare = original;
  }
  return statements
    .filter((source) => /^\s*(select|update|delete|with)/i.test(source))
    .map((source) => {
      const unquoted = source.replace(/'(?:[^']|'')*'/g, "");
      const params = Array.from({ length: (unquoted.match(/\?/g) ?? []).length }, () => null);
      const rows = original(`EXPLAIN QUERY PLAN ${source}`).all(...params) as { detail: string }[];
      return { sql: source, plan: rows.map((row) => row.detail) };
    });
}
