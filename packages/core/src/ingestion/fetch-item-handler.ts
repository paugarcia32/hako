import type { ItemFetchResult } from "@hako/db";
import { chunkerVersion } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { FetchItemPayload } from "@hako/schemas";
import { toNewChunks } from "../search/to-new-chunks.js";
import type { FetchItemHandlerDeps } from "./models/fetch-item-handler-deps.js";

// Below this, what Defuddle finds is a landing page or a stub, not something to read.
export const minArticleWords = 100;

export function createFetchItemHandler(deps: FetchItemHandlerDeps): JobHandler<FetchItemPayload> {
  const { store } = deps;

  return {
    payload: FetchItemPayload,
    visibility: "user",

    hooks: {
      onRetry({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "pending");
      },
      onCancel({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "skipped");
      },
      onDismiss({ itemId }, repos) {
        repos.items.setFetchStatus(itemId, "skipped");
      },
    },

    async run({ itemId }, { log, progress }) {
      const item = store.items.findById(itemId);
      if (!item) {
        log.debug({ itemId }, "item deleted or in the trash, not fetched");
        return;
      }

      progress({ step: "fetching_page" });
      const page = await deps.fetchPage(item.url);
      progress({ step: "extracting_text" });
      const article = await deps.extractArticle(page.html, page.url);
      const isArticle = article.wordCount >= minArticleWords;
      const chunks = isArticle ? toNewChunks(article.contentMd) : [];

      const saved = store.transaction((repos) => {
        const current = repos.items.findById(itemId);
        if (!current) return false;
        const now = deps.now();
        const { contentMd, wordCount, title: extracted, ...metadata } = article;
        const title = current.titleSource === "user" ? undefined : extracted;
        const result: ItemFetchResult = {
          ...metadata,
          title: title ?? current.title,
          titleSource: title ? "extracted" : current.titleSource,
          type: isArticle ? "article" : "link",
          fetchedAt: now,
          updatedAt: now,
        };
        repos.items.saveFetchResult(itemId, result);
        if (isArticle) {
          repos.itemContent.upsert({
            itemId,
            contentMd,
            wordCount,
            extractedAt: now,
            indexVersion: chunkerVersion,
          });
        } else {
          repos.itemContent.delete(itemId);
        }
        repos.chunks.replaceForItem(itemId, chunks);
        return true;
      });

      if (saved) {
        log.info(
          {
            itemId,
            url: item.url,
            type: isArticle ? "article" : "link",
            wordCount: article.wordCount,
          },
          "item fetched",
        );
      }
    },

    onFailed({ itemId }, failure, { log }) {
      store.items.setFetchStatus(itemId, "failed", failure.code);
      log.warn({ itemId, code: failure.code }, "item fetch failed");
    },
  };
}
