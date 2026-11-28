import { vocabulary } from "../library-text.js";
import type { BenchSuite } from "../models/bench-suite.js";

const common = vocabulary[0] ?? "";
const rare = vocabulary[2500] ?? "";

export const searchSuite: BenchSuite = {
  name: "search",
  cases: ({ store }) => {
    const search = (terms: string[]) =>
      store.search.searchItemIds({
        text: { terms, phrases: [] },
        filters: [],
        groupBy: "none",
        offset: 0,
        limit: 50,
      });
    const rareIds = search([rare]);
    return [
      { name: "one common word", run: () => search([common]) },
      { name: "one rare word", run: () => search([rare]) },
      { name: "common and rare word", run: () => search([common, rare]) },
      {
        name: "snippets of a page",
        run: () => store.search.snippets(rareIds, { terms: [rare], phrases: [] }),
      },
    ];
  },
};
