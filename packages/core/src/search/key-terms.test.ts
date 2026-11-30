import { describe, expect, it } from "vitest";
import { keyTerms, wordsOf } from "./key-terms.js";

const termsOf = (...args: Parameters<typeof keyTerms>) => keyTerms(...args).map((t) => t.term);

function statsOf(total: number, counts: Record<string, number>) {
  return { total, count: (terms: string[]) => new Map(terms.map((t) => [t, counts[t] ?? 0])) };
}

describe("wordsOf", () => {
  it("folds case and accents and splits on anything that isn't a letter or digit", () => {
    expect(wordsOf("Una CANCIÓN, l'été — naïve_café x2 2026 ab")).toEqual([
      "una",
      "cancion",
      "ete",
      "naive",
      "cafe",
    ]);
  });
});

describe("keyTerms", () => {
  it("drops words most documents have, without a stop-word list", () => {
    const source = { title: "", fields: [], documents: ["the zeppelin the airship the"] };

    const terms = termsOf(source, statsOf(1000, { the: 900, zeppelin: 5, airship: 8 }));

    expect(terms).toEqual(["zeppelin", "airship"]);
  });

  it("drops words only this item has, since they can't find another one", () => {
    const source = { title: "", fields: [], documents: ["zeppelin xqzv", "xqzv"] };

    expect(termsOf(source, statsOf(1000, { zeppelin: 5, xqzv: 2 }))).toEqual(["zeppelin"]);
  });

  it("weighs words in the title above words in the text", () => {
    const source = { title: "Airship", fields: [], documents: ["zeppelin zeppelin airship"] };

    expect(termsOf(source, statsOf(1000, { zeppelin: 10, airship: 10 }))).toEqual([
      "airship",
      "zeppelin",
    ]);
  });

  it("drops a word in more than a thousand documents, even in a large library", () => {
    const source = { title: "", fields: [], documents: ["zeppelin airship"] };

    expect(termsOf(source, statsOf(1_000_000, { zeppelin: 1001, airship: 900 }))).toEqual([
      "airship",
    ]);
  });

  it("keeps every word of a small library", () => {
    const source = { title: "Zeppelin", fields: [], documents: [] };

    expect(termsOf(source, statsOf(10, { zeppelin: 5 }))).toEqual(["zeppelin"]);
  });
});
