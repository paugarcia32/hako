import { describe, expect, it } from "vitest";
import { flagFilterKinds, flagFilters } from "./filter-flags.js";
import { parseFilter } from "./parse-filter.js";
import { serializeFilter } from "./serialize-query.js";

describe("flag filters", () => {
  it.each(flagFilterKinds)("%s survives a serialize and parse round trip", (kind) => {
    const { key, value } = flagFilters[kind];
    const filter = { kind, negated: true } as const;

    expect(serializeFilter(filter)).toBe(`-${key}:${value}`);
    expect(parseFilter(key, [value], true)).toEqual(filter);
  });
});
