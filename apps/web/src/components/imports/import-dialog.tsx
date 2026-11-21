import { Button, Dialog, Spinner, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { importFilesAccept, isImportFile } from "../../lib/file-intake-route.js";
import { hako } from "../../lib/hako-client.js";
import { defaultImportForm, toImportOptions } from "../../lib/import-options.js";
import {
  importButtonLabel,
  importFailureText,
  importItemCount,
  importStatusLine,
} from "../../lib/import-text.js";
import type { ImportFormValues } from "../../models/import-form-values.js";
import { importQuery } from "../../queries/import-queries.js";
import { FileDropZone } from "../files/file-drop-zone.js";
import { ImportPreview } from "./import-preview.js";

type Props = {
  open: boolean;
  onClose(): void;
  // A file dropped on the window: the dialog opens already reading it.
  file?: File | undefined;
};

const dropHint =
  "Bookmarks exported from Chrome, Firefox, Safari, Raindrop, Pocket, Instapaper, Readwise… as HTML or CSV";

export function ImportDialog({ open, onClose, file: initialFile }: Props) {
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [importId, setImportId] = useState<string>();
  const [values, setValues] = useState<ImportFormValues>(defaultImportForm);
  const uploaded = useRef<File>(undefined);

  const upload = useMutation({
    mutationFn: (file: File) => hako.imports.upload(file, file.name),
    onSuccess: (created) => setImportId(created.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["imports"] }),
  });
  const detail = useQuery(importQuery(importId));
  const start = useMutation({
    mutationFn: (id: string) => hako.imports.start(id, toImportOptions(values)),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["imports"] });
      void queryClient.invalidateQueries({ queryKey: ["jobs"] });
    },
  });
  const cancel = useMutation({
    mutationFn: (id: string) => hako.imports.cancel(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["imports"] }),
  });

  const status = detail.data?.status;
  const reading =
    upload.isPending || (importId !== undefined && !detail.data) || status === "reading";

  function pick(file: File) {
    uploaded.current = file;
    upload.mutate(file);
  }

  useEffect(() => {
    if (open && initialFile && uploaded.current !== initialFile) pick(initialFile);
  }, [open, initialFile]);

  function reset() {
    uploaded.current = undefined;
    setImportId(undefined);
    setValues(defaultImportForm);
    upload.reset();
    start.reset();
  }

  function close() {
    reset();
    onClose();
  }

  // Closing with an import waiting for its start drops it, like Cancel.
  function dismiss() {
    if (importId && (status === "reading" || status === "ready")) {
      cancel.mutate(importId, {
        onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
      });
    }
    close();
  }

  function handleStart(id: string) {
    start.mutate(id, {
      onSuccess: () => {
        close();
        toast.show({
          message: "Importing in the background",
          tone: "success",
          action: {
            label: "View",
            onClick: () =>
              void navigate({ to: "/settings/imports/$importId", params: { importId: id } }),
          },
        });
      },
    });
  }

  const counts = detail.data?.counts;
  const itemCount = counts ? importItemCount(counts, values.duplicates) : 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) dismiss();
      }}
      title="Import bookmarks"
      description={
        status === "ready" ? "Check what Hako found. Nothing is added until you import." : undefined
      }
      className="max-w-xl"
      actions={
        status === "ready" && detail.data ? (
          <>
            <Button variant="ghost" onClick={dismiss}>
              Cancel
            </Button>
            <Button
              variant="primary"
              disabled={itemCount === 0}
              loading={start.isPending}
              onClick={() => handleStart(detail.data.id)}
            >
              {importButtonLabel(itemCount)}
            </Button>
          </>
        ) : undefined
      }
    >
      {status === "failed" && detail.data && (
        <>
          <p role="alert" className="text-danger text-sm">
            {importFailureText(detail.data.errorCode)}
          </p>
          <Button className="self-start" onClick={reset}>
            Choose another file
          </Button>
        </>
      )}
      {status !== "failed" && reading && (
        <div className="flex items-center gap-3 py-6 text-secondary text-sm">
          <Spinner label="Reading" />
          <span className="flex-1">
            {detail.data ? importStatusLine(detail.data) : "Reading file…"}
          </span>
          <Button variant="ghost" onClick={dismiss}>
            Cancel
          </Button>
        </div>
      )}
      {status === "ready" && detail.data && (
        <ImportPreview detail={detail.data} values={values} onChange={setValues} />
      )}
      {!importId && !upload.isPending && (
        <>
          <FileDropZone
            accept={importFilesAccept}
            accepts={isImportFile}
            prompt="Drop a bookmarks file here, or choose one"
            hint={dropHint}
            onFile={pick}
          />
          {upload.isError && (
            <p role="alert" className="text-danger text-sm">
              {errorMessage(upload.error)}
            </p>
          )}
        </>
      )}
      {start.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(start.error)}
        </p>
      )}
    </Dialog>
  );
}
