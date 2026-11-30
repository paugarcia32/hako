import { useCallback } from "react";
import { hako } from "../lib/hako-client.js";
import type { SaveLinkOptions } from "../models/save-link-options.js";
import { useLibraryMutation } from "./use-library-mutation.js";
import { useSavedItemFeedback } from "./use-saved-item-feedback.js";

export function useSaveLink() {
  const { onOperation, afterSave } = useSavedItemFeedback();
  const { mutateAsync } = useLibraryMutation((url: string) =>
    hako.items.save({ url }, { onOperation }),
  );
  return useCallback(
    async (url: string, options?: SaveLinkOptions) => {
      const { item, created, restoredFromTrash } = await mutateAsync(url);
      afterSave(item.id, created, restoredFromTrash === true, options);
    },
    [mutateAsync, afterSave],
  );
}
