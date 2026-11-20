import type { OpmlImportResult } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useCallback, useMemo, useRef } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { useLibraryMutation } from "./use-library-mutation.js";

export function importSummary({ added, existing, invalid }: OpmlImportResult): string {
  const parts = [`Added ${added} feed${added === 1 ? "" : "s"}`];
  if (existing > 0) parts.push(`${existing} already followed`);
  if (invalid.length > 0) parts.push(`${invalid.length} invalid`);
  return parts.join(" · ");
}

// Export downloads a file; import opens a file picker and reports what it added.
export function useOpml() {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const importFile = useLibraryMutation((file: File, mutation) =>
    hako.feeds.importOpml(file, file.name, mutation),
  );

  const exportOpml = useCallback(async () => {
    try {
      const xml = await hako.feeds.exportOpml();
      const url = URL.createObjectURL(new Blob([xml], { type: "text/x-opml" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "hako-feeds.opml";
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
  }, [toast]);

  const onFileChange = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      importFile.mutate(file, {
        onSuccess: (result) => toast.show({ message: importSummary(result), tone: "success" }),
        onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
        onSettled: () => {
          if (input.current) input.current.value = "";
        },
      });
    },
    [importFile, toast],
  );

  return useMemo(
    () => ({
      input,
      importing: importFile.isPending,
      pickFile: () => input.current?.click(),
      onFileChange,
      exportOpml,
    }),
    [importFile.isPending, onFileChange, exportOpml],
  );
}
