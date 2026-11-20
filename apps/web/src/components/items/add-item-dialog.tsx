import { type CreateItemInput, maxNoteLength, type Operation } from "@hako/schemas";
import { Button, Dialog, Input, Select, Textarea, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useRef, useState } from "react";
import { useOperationStack } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { parseTags } from "../../lib/parse-tags.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { useOperationToast } from "../../queries/use-operation-toast.js";

type Props = { open: boolean; onClose(): void };

const noProject = "none";

export function AddItemDialog({ open, onClose }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const projects = useQuery(projectsQuery);
  const lastOperation = useRef<Operation>(undefined);
  const save = useLibraryMutation((input: CreateItemInput) =>
    hako.items.save(input, {
      onOperation: (operation) => {
        lastOperation.current = operation;
      },
    }),
  );
  const operations = useOperationToast();
  const stack = useOperationStack();
  const [url, setUrl] = useState("");
  const [projectId, setProjectId] = useState(noProject);
  const [tags, setTags] = useState("");
  const [note, setNote] = useState("");

  function close() {
    setUrl("");
    setProjectId(noProject);
    setTags("");
    setNote("");
    save.reset();
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const tagList = parseTags(tags);
    const { item, created, restoredFromTrash } = await save.mutateAsync({
      url,
      ...(projectId !== noProject && { projectId }),
      ...(tagList.length > 0 && { tags: tagList }),
      ...(note.trim() && { note }),
    });
    close();
    if (created || restoredFromTrash) {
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
          onClick: () => void navigate({ to: "/items/$itemId", params: { itemId: item.id } }),
        },
      });
      return;
    }
    await navigate({
      to: "/items/$itemId",
      params: { itemId: item.id },
      search: { existing: true },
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
      description="Paste a link. Organizing it can wait."
    >
      <form
        onSubmit={(e) => void handleSubmit(e).catch(() => undefined)}
        className="flex flex-col gap-4"
      >
        <Input
          label="URL"
          type="url"
          mono
          required
          autoFocus
          placeholder="https://"
          value={url}
          error={save.isError ? errorMessage(save.error) : undefined}
          onChange={(e) => setUrl(e.target.value)}
        />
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
          <Button type="submit" variant="primary" loading={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
