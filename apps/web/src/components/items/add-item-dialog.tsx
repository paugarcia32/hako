import { type CreateItemInput, maxNoteLength, type Operation } from "@hako/schemas";
import { Button, Dialog, Input, Select, Textarea, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useOperationStack } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { parseTags } from "../../lib/parse-tags.js";
import { isSupportedFile, supportedFilesAccept } from "../../lib/supported-files.js";
import type { FileUploadOptions } from "../../models/file-upload-options.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { useOperationToast } from "../../queries/use-operation-toast.js";
import { FileDropZone } from "../files/file-drop-zone.js";

type Props = {
  open: boolean;
  onClose(): void;
  // A file dropped or pasted on the app: the dialog opens with it chosen.
  file?: File | undefined;
};

const noProject = "none";

export function AddItemDialog({ open, onClose, file: initialFile }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const projects = useQuery(projectsQuery);
  const lastOperation = useRef<Operation>(undefined);
  const onOperation = (operation: Operation) => {
    lastOperation.current = operation;
  };
  const saveLink = useLibraryMutation((input: CreateItemInput) =>
    hako.items.save(input, { onOperation }),
  );
  const saveFile = useLibraryMutation((input: { file: File; options: FileUploadOptions }) =>
    hako.files.upload(input.file, input.options, { onOperation }),
  );
  const operations = useOperationToast();
  const stack = useOperationStack();
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | undefined>(initialFile);
  const [projectId, setProjectId] = useState(noProject);
  const [tags, setTags] = useState("");
  const [note, setNote] = useState("");
  const pending = saveLink.isPending || saveFile.isPending;
  const failed = saveLink.isError || saveFile.isError;
  const failure = saveLink.error ?? saveFile.error;

  useEffect(() => {
    if (open) setFile(initialFile);
  }, [open, initialFile]);

  function close() {
    setUrl("");
    setFile(undefined);
    setProjectId(noProject);
    setTags("");
    setNote("");
    saveLink.reset();
    saveFile.reset();
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const tagList = parseTags(tags);
    const trimmedNote = note.trim() ? note : undefined;
    const projectOption = projectId !== noProject ? projectId : undefined;

    if (file) {
      const item = await saveFile.mutateAsync({
        file,
        options: {
          name: file.name,
          ...(projectOption && { projectId: projectOption }),
          ...(tagList.length > 0 && { tags: tagList }),
          ...(trimmedNote && { note: trimmedNote }),
        },
      });
      close();
      afterSave(item.id, true, false);
      return;
    }

    const { item, created, restoredFromTrash } = await saveLink.mutateAsync({
      url,
      ...(projectOption && { projectId: projectOption }),
      ...(tagList.length > 0 && { tags: tagList }),
      ...(trimmedNote && { note: trimmedNote }),
    });
    close();
    afterSave(item.id, created, restoredFromTrash === true);
  }

  // A new item (or one restored from trash) gets a toast with Undo; an existing one is opened.
  function afterSave(itemId: string, created: boolean, restoredFromTrash: boolean) {
    if (!created && !restoredFromTrash) {
      void navigate({ to: "/items/$itemId", params: { itemId }, search: { existing: true } });
      return;
    }
    const operation = lastOperation.current;
    lastOperation.current = undefined;
    if (operation) stack.push(operation);
    toast.show({
      message: restoredFromTrash ? "Restored from trash" : "Saved to Inbox",
      tone: "success",
      duration: 8000,
      ...(operation && {
        action: { label: "Undo", onClick: () => void operations.undo(operation) },
      }),
      secondaryAction: {
        label: "Open",
        onClick: () => void navigate({ to: "/items/$itemId", params: { itemId } }),
      },
    });
  }

  const projectOptions = [
    { value: noProject, label: "Inbox (no project)" },
    ...(projects.data?.map((p) => ({ value: p.id, label: p.name })) ?? []),
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title="Add item"
      description="Paste a link, or choose a PDF, image, Markdown or text file. Organizing it can wait."
    >
      <form
        onSubmit={(e) => void handleSubmit(e).catch(() => undefined)}
        className="flex flex-col gap-4"
      >
        {file ? (
          <div className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
            <span className="min-w-0 truncate text-primary text-sm">{file.name}</span>
            <Button variant="ghost" onClick={() => setFile(undefined)}>
              Remove file
            </Button>
          </div>
        ) : (
          <>
            <Input
              label="URL"
              type="url"
              mono
              required={!file}
              autoFocus
              placeholder="https://"
              value={url}
              error={failed && !file ? errorMessage(failure) : undefined}
              onChange={(e) => setUrl(e.target.value)}
            />
            <FileDropZone
              accept={supportedFilesAccept}
              accepts={isSupportedFile}
              prompt="Or drop a file here, choose one, or paste it"
              hint="PDF, PNG, JPEG, WebP, GIF, Markdown or text"
              onFile={setFile}
            />
          </>
        )}
        {failed && file && (
          <p role="alert" className="text-danger text-sm">
            {errorMessage(failure)}
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Project"
            value={projectId}
            onValueChange={setProjectId}
            options={projectOptions}
          />
          <Input
            label="Tags"
            placeholder="rust, ux"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
          />
        </div>
        <Textarea
          label="Note"
          hint="Optional. Why you saved it, what to do with it."
          maxLength={maxNoteLength}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={pending}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
