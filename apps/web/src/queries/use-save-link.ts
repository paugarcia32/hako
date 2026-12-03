import type { CreateItemInput } from "@hako/schemas";
import { useCallback } from "react";
import { hako } from "../lib/hako-client.js";
import type { SaveLinkOptions } from "../models/save-link-options.js";
import { useLibraryMutation } from "./use-library-mutation.js";
import { useSavedItemFeedback } from "./use-saved-item-feedback.js";

export function useSaveLink() {
  const { onOperation, afterSave } = useSavedItemFeedback();
  const { mutateAsync } = useLibraryMutation((input: CreateItemInput) =>
    hako.items.save(input, { onOperation }),
  );
  return useCallback(
    async (input: CreateItemInput, options?: SaveLinkOptions) => {
      const { item, created, restoredFromTrash } = await mutateAsync(input);
      afterSave(item.id, created, restoredFromTrash === true, options);
    },
    [mutateAsync, afterSave],
  );
}
