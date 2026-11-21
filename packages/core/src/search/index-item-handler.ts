import { chunkerVersion } from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { IndexItemPayload } from "@hako/schemas";
import { indexFileText } from "../files/index-file-text.js";
import { indexNote } from "../notes/note-text.js";
import type { IndexItemHandlerDeps } from "./models/index-item-handler-deps.js";
import { toNewChunks } from "./to-new-chunks.js";

export function createIndexItemHandler({
  store,
}: IndexItemHandlerDeps): JobHandler<IndexItemPayload> {
  return {
    payload: IndexItemPayload,
    visibility: "internal",

    async run({ itemId }, { log }) {
      const item = store.items.findById(itemId);
      if (!item) {
        log.debug({ itemId }, "item deleted or in the trash, not indexed");
        return;
      }
      const chunkCount = store.transaction((repos) => {
        for (const note of repos.notes.listForItem(itemId)) indexNote(repos, note);
        // A file is chunked from the text `process_file` and `ocr_file` stored. One not read yet
        // (no index version) keeps its chunks: it has no stored text to chunk.
        if (item.type === "file") {
          const read = item.file && repos.assets.find(item.file.id)?.indexVersion !== undefined;
          return read ? indexFileText(repos, item) : 0;
        }
        const content = repos.itemContent.find(itemId);
        if (!content) {
          repos.chunks.deleteForItem(itemId);
          return 0;
        }
        const chunks = toNewChunks(content.contentMd);
        repos.chunks.replaceForItem(itemId, chunks);
        repos.itemContent.setIndexVersion(itemId, chunkerVersion);
        return chunks.length;
      });
      log.debug({ itemId, chunkCount, chunkerVersion }, "item indexed");
    },
  };
}
