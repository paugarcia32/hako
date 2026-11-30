import { relatedItemIds } from "@hako/core/search";
import type { BenchSuite } from "../models/bench-suite.js";

const limit = 5;
const chunkCount = "(SELECT count(*) FROM chunks c WHERE c.item_id = i.id)";

export const relatedSuite: BenchSuite = {
  name: "related",
  cases: ({ db, store }) => {
    // The file holds two libraries: take the first match in the measured one.
    const pick = (where: string) => {
      const ids = db.$client
        .prepare(`SELECT i.id FROM items i WHERE i.deleted_at IS NULL AND ${where} LIMIT 50`)
        .pluck()
        .all() as string[];
      return ids.map((id) => store.items.findById(id)).find((item) => item !== undefined);
    };
    const cases = [
      ["article", pick(`i.type = 'article' AND ${chunkCount} BETWEEN 5 AND 20`)],
      ["long text", pick(`${chunkCount} > 80`)],
      ["post", pick(`i.type = 'post' AND ${chunkCount} > 0`)],
      [
        "link with tags, no text",
        pick(
          `i.type = 'link' AND ${chunkCount} = 0 AND EXISTS (SELECT 1 FROM item_tags t WHERE t.item_id = i.id)`,
        ),
      ],
    ] as const;
    return cases.flatMap(([name, item]) =>
      item ? [{ name, run: () => relatedItemIds(store, item, limit) }] : [],
    );
  },
};
