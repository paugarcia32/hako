import { useCallback } from "react";
import { hako } from "../lib/hako-client.js";
import type { SaveLinkOptions } from "../models/save-link-options.js";
import { useLibraryMutation } from "./use-library-mutation.js";
import { useSavedItemFeedback } from "./use-saved-item-feedback.js";

export function useSaveFile() {
  const { onOperation, afterSave } = useSavedItemFeedback();
  const { mutateAsync } = useLibraryMutation((file: File) =>
    hako.files.upload(file, { name: file.name }, { onOperation }),
  );
  return useCallback(
    async (file: File, options?: SaveLinkOptions) => {
      const item = await mutateAsync(file);
      afterSave(item.id, true, false, options);
    },
    [mutateAsync, afterSave],
  );
}
