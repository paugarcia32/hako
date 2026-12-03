import { type CreateItemInput, maxNoteLength } from "@hako/schemas";
import { Button, Dialog, Input, Select, Textarea } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { parseTags } from "../../lib/parse-tags.js";
import { isSupportedFile, supportedFilesAccept } from "../../lib/supported-files.js";
import type { FileUploadOptions } from "../../models/file-upload-options.js";
import type { UploadTarget } from "../../models/upload-target.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { useSavedItemFeedback } from "../../queries/use-saved-item-feedback.js";
import { FileDropZone } from "../files/file-drop-zone.js";

type Props = {
  open: boolean;
  onClose(): void;
  file?: File | undefined;
  target: UploadTarget;
};

const noProject = "none";

export function AddItemDialog({ open, onClose, file: initialFile, target }: Props) {
  const projects = useQuery(projectsQuery);
  const { onOperation, afterSave } = useSavedItemFeedback();
  const saveLink = useLibraryMutation((input: CreateItemInput) =>
    hako.items.save(input, { onOperation }),
  );
  const saveFile = useLibraryMutation((input: { file: File; options: FileUploadOptions }) =>
    hako.files.upload(input.file, input.options, { onOperation }),
  );
  const [url, setUrl] = useState("");
  const [file, setFile] = useState<File | undefined>(initialFile);
  const [projectId, setProjectId] = useState(noProject);
  const [tags, setTags] = useState("");
  const [note, setNote] = useState("");
  const pending = saveLink.isPending || saveFile.isPending;
  const failed = saveLink.isError || saveFile.isError;
  const failure = saveLink.error ?? saveFile.error;

  const targetProjectId = target.projectId ?? noProject;
  const targetTags = target.tags?.join(", ") ?? "";
  useEffect(() => {
    if (!open) return;
    setFile(initialFile);
    setProjectId(targetProjectId);
    setTags(targetTags);
  }, [open, initialFile, targetProjectId, targetTags]);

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
