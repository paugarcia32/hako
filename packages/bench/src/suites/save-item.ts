import { storeItemText } from "@hako/core/items";
import { userRef } from "@hako/db";
import { articleMarkdown, title } from "../library-text.js";
import type { BenchSuite } from "../models/bench-suite.js";
import { createRandom } from "../random.js";
import { libraryNow } from "../seed-library.js";

const articleWords = 1_200;

export const saveItemSuite: BenchSuite = {
  name: "save-item",
  writes: true,
  cases: ({ store }) => {
    const random = createRandom(99);
    let n = 0;
    const save = (withText: boolean) => {
      const id = `bench-save-${n++}`;
      const url = `https://bench.example/${id}`;
      const at = libraryNow;
      const text = withText ? articleMarkdown(random, articleWords) : undefined;
      store.transaction((repos) => {
        repos.items.insert({
          id,
          url,
          urlNormalized: url,
          title: title(random),
          titleSource: "extracted",
          type: withText ? "article" : "link",
          status: "inbox",
          createdBy: userRef,
          fetchStatus: "ok",
          createdAt: at,
          updatedAt: at,
        });
        if (text)
          storeItemText(repos, id, { contentMd: text, wordCount: articleWords, extractedAt: at });
      });
    };
    return [
      { name: "link without text", run: () => save(false) },
      { name: `article, ${articleWords} words`, run: () => save(true) },
    ];
  },
};
