import { parseQuery } from "./parse-query.js";
import { serializeQuery } from "./serialize-query.js";

export function normalizeQuery(input: string): string {
  return serializeQuery(parseQuery(input));
}
