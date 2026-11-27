import { describe, expect, it } from "vitest";
import { ftsMatch } from "./fts-match.js";

describe("ftsMatch", () => {
  it("searches the last word as a prefix and quotes every term", () => {
    expect(ftsMatch({ terms: ["rust", "prog"], phrases: [] })).toEqual({
      each: ['"rust"', '"prog"*'],
      any: '"rust" OR "prog"*',
    });
  });

  it("searches a one-letter last word whole, since as a prefix it matches nearly everything", () => {
    expect(ftsMatch({ terms: ["rust", "a"], phrases: [] })?.each).toEqual(['"rust"', '"a"']);
    expect(ftsMatch({ terms: ["ru"], phrases: [] })?.each).toEqual(['"ru"*']);
  });

  it("quotes FTS5 syntax so it is searched as plain words", () => {
    expect(ftsMatch({ terms: ['a"b', "NEAR"], phrases: ["two words"] })?.each).toEqual([
      '"a""b"',
      '"NEAR"*',
      '"two words"',
    ]);
  });
});
