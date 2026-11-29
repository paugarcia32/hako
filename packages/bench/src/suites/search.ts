import type { SearchText } from "@hako/db";
import { vocabulary } from "../library-text.js";
import type { BenchSuite } from "../models/bench-suite.js";

// By rank in the seeded library: in 95% of chunks (like "the"), in 17% of items, in 5%.
const everywhere = vocabulary[0] ?? "";
const common = vocabulary[200] ?? "";
const rare = vocabulary[2500] ?? "";

export const searchSuite: BenchSuite = {
  name: "search",
  cases: ({ store }) => {
    const search = (text: SearchText) =>
      store.search.searchItemIds({ text, filters: [], groupBy: "none", offset: 0, limit: 50 });
    const rareIds = search({ terms: [rare], phrases: [] });
    return [
      { name: "common word, typing (prefix)", run: () => search({ terms: [common], phrases: [] }) },
      { name: "common word, whole", run: () => search({ terms: [], phrases: [common] }) },
      { name: "rare word", run: () => search({ terms: [rare], phrases: [] }) },
      { name: "common and rare word", run: () => search({ terms: [common, rare], phrases: [] }) },
      { name: "word in every text", run: () => search({ terms: [everywhere], phrases: [] }) },
      {
        name: "count, common word",
        run: () => store.items.count({ filters: [], text: { terms: [common], phrases: [] } }),
      },
      {
        name: "snippets of a page",
        run: () => store.search.snippets(rareIds, { terms: [rare], phrases: [] }),
      },
    ];
  },
};
