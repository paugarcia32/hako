import type { ItemFetchResult } from "@hako/db";
import { chunkerVersion, type ItemFetchOutcome, ServedFileError } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { FetchItemPayload } from "@hako/schemas";
import { ExternalError } from "../errors.js";
import { convertLinkToFile } from "../files/convert-link-to-file.js";
import { storeItemImageJob } from "../images/image-jobs.js";
import { itemChunks } from "../search/item-chunks.js";
import { readArchiveFallback } from "../settings/archive-fallback.js";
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
      if (!item?.url) {
        log.debug({ itemId }, "item deleted, in the trash or a file, not fetched");
        return;
      }

      let outcome: ItemFetchOutcome;
      try {
        outcome = await deps.fetchItem(item.url, {
          archiveFallback: readArchiveFallback(store),
          progress: (step) => progress({ step }),
        });
      } catch (err) {
        if (!(err instanceof ServedFileError) || !deps.files) throw err;
        // Not a page: the site serves a file (a PDF, an image, text), which is kept as the item.
        if (!(await convertLinkToFile(deps.files, itemId, item.url, err.file))) {
          throw fetchUnsupported();
        }
        log.info({ itemId, bytes: err.file.bytes.byteLength }, "saved URL is a file");
        return;
      }
      const article = outcome.result;
      const hasText = article.wordCount >= minArticleWords;
      const type = article.kind ?? (hasText ? "article" : "link");
      const { transcript } = article;
      const chunks = itemChunks(hasText ? article.contentMd : undefined, transcript);

      const saved = store.transaction((repos) => {
        const current = repos.items.findById(itemId);
        if (!current) return false;
        const now = deps.now();
        const {
          contentMd,
          wordCount,
          title: extracted,
          via,
          kind: _kind,
          publishedAt,
          transcript: _transcript,
          ...metadata
        } = article;
        // What the user wrote by hand wins over anything fetched.
        const edited = new Set(current.editedFields);
        const keepsText = edited.has("content");
        const titleIsUser = current.titleSource === "user" || edited.has("title");
        const title = titleIsUser ? undefined : extracted;
        const result: ItemFetchResult = {
          ...metadata,
          ...(publishedAt && { publishedAt: new Date(publishedAt) }),
          title: title ?? current.title,
          titleSource: title ? "extracted" : current.titleSource,
          type,
          fetchStatus: outcome.status,
          fetchedVia: via,
          fetchTried: outcome.tried,
          fetchedAt: now,
          updatedAt: now,
        };
        if (outcome.status === "limited") result.fetchError = outcome.reason;
        // Site APIs (e.g. Reddit's oEmbed) carry no icon; the site's icon is still right.
        if (!result.faviconUrl && current.faviconUrl) result.faviconUrl = current.faviconUrl;
        if (edited.has("description")) {
          if (current.description) result.description = current.description;
          else delete result.description;
        }
        if (keepsText) {
          // The pasted text stays the item's content, so a `limited` page can't hide it.
          result.type = current.type;
          result.fetchStatus = "ok";
          result.fetchedVia = "user";
          delete result.fetchError;
        }
        repos.items.saveFetchResult(itemId, result);
        const [bestImage] = outcome.imageCandidates;
        if (bestImage && !edited.has("image") && current.image?.originUrl !== bestImage) {
          deps.enqueue(storeItemImageJob(itemId, outcome.imageCandidates), repos.jobs);
        }
        if (keepsText) return true;
        if (transcript) {
          repos.itemTranscripts.replace({
            itemId,
            ...transcript,
            indexVersion: chunkerVersion,
            updatedAt: now,
          });
        } else {
          repos.itemTranscripts.delete(itemId);
        }
        if (hasText) {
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
            type,
            wordCount: article.wordCount,
            via: article.via,
            tried: outcome.tried,
            ...(outcome.status === "limited" && { limited: outcome.reason }),
          },
          outcome.status === "limited" ? "item fetched, only the link" : "item fetched",
        );
      }
    },

    onFailed({ itemId }, failure, { log }) {
      store.items.setFetchStatus(itemId, "failed", failure.code);
      log.warn({ itemId, code: failure.code }, "item fetch failed");
    },
  };
}

// The URL serves a file whose bytes are none of the kinds Hako reads.
function fetchUnsupported(): ExternalError {
  return new ExternalError(
    "fetch_unsupported_type",
    "This kind of file cannot be read yet",
    {},
    { retryable: false },
  );
}
