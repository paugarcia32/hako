import { useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { defaultImportForm, toImportOptions } from "../lib/import-options.js";
import { defaultImportSourceId, importSourceFor } from "../lib/import-sources.js";
import type { ImportFormValues } from "../models/import-form-values.js";
import type { ImportSourceId } from "../models/import-source.js";
import { importQuery } from "./import-queries.js";

// The import being prepared on the New import tab: upload, preview, options, start. It lives in
// the page so it survives a visit to the History tab.
export function useImportFlow() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [sourceId, setSourceId] = useState<ImportSourceId>(defaultImportSourceId);
  const [file, setFile] = useState<File>();
  const [importId, setImportId] = useState<string>();
  const [values, setValues] = useState<ImportFormValues>(defaultImportForm);

  const refresh = () =>
    Promise.all(
      ["imports", "jobs"].map((key) => queryClient.invalidateQueries({ queryKey: [key] })),
    );
  const upload = useMutation({
    mutationFn: (chosen: File) => hako.imports.upload(chosen, chosen.name),
    onSettled: refresh,
  });
  const detail = useQuery(importQuery(importId));
  const start = useMutation({
    mutationFn: (id: string) => hako.imports.start(id, toImportOptions(values)),
    onSettled: refresh,
  });
  const cancel = useMutation({
    mutationFn: (id: string) => hako.imports.cancel(id),
    onSettled: refresh,
  });

  const status = detail.data?.status;
  const [matchedImportId, setMatchedImportId] = useState<string>();
  if (detail.data && status !== "reading" && matchedImportId !== detail.data.id) {
    setMatchedImportId(detail.data.id);
    setSourceId(importSourceFor(detail.data, sourceId));
  }
  const waiting = status === "reading" || status === "ready";

  function discard() {
    if (importId && waiting) {
      cancel.mutate(importId, {
        onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
      });
    }
    setFile(undefined);
    setImportId(undefined);
    setValues(defaultImportForm);
    upload.reset();
    start.reset();
  }

  function pickFile(chosen: File) {
    discard();
    setFile(chosen);
    upload.mutate(chosen, { onSuccess: (created) => setImportId(created.id) });
  }

  // An import uploaded earlier and never started, e.g. before a reload.
  function resume(id: string) {
    setImportId(id);
  }

  // The import moved on to the History tab: nothing is left to cancel.
  function clear() {
    setFile(undefined);
    setImportId(undefined);
    setValues(defaultImportForm);
    upload.reset();
  }

  return {
    sourceId,
    setSourceId,
    file,
    importId,
    values,
    setValues,
    upload,
    detail,
    start,
    cancel,
    reading: upload.isPending || (importId !== undefined && !detail.data) || status === "reading",
    pickFile,
    resume,
    discard,
    clear,
  };
}
