import { Button, Dialog, Input, Select, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { parseTags } from "../lib/parse-tags.js";
import { projectsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";

type Props = { open: boolean; onClose(): void };

const noProject = "none";

export function AddItemDialog({ open, onClose }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const projects = useQuery(projectsQuery);
  const save = useLibraryMutation(hako.items.save);
  const [url, setUrl] = useState("");
  const [projectId, setProjectId] = useState(noProject);
  const [tags, setTags] = useState("");

  function close() {
    setUrl("");
    setProjectId(noProject);
    setTags("");
    save.reset();
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const tagList = parseTags(tags);
    const { item, created } = await save.mutateAsync({
      url,
      ...(projectId !== noProject && { projectId }),
      ...(tagList.length > 0 && { tags: tagList }),
    });
    close();
    if (created) {
      toast.show({
        message: "Saved to Inbox",
        tone: "success",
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
