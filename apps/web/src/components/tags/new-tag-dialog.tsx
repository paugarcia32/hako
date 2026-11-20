import type { TagSummary } from "@hako/schemas";
import { Button, Dialog, Input, Textarea } from "@hako/ui";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { SimilarTagsHint } from "./similar-tags-hint.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onUseExisting(tag: TagSummary): void;
};

export function NewTagDialog({ open, onOpenChange, onUseExisting }: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string>();
  const create = useLibraryMutation(hako.tags.create, {});

  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setError(undefined);
    }
  }, [open]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    try {
      await create.mutateAsync({ name: name.trim(), description: description.trim() });
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="New tag">
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Input
            label="Name"
            required
            autoFocus
            maxLength={64}
            value={name}
            error={error}
            onChange={(e) => setName(e.target.value)}
          />
          <SimilarTagsHint
            name={name}
            onPick={(tag) => {
              onOpenChange(false);
              onUseExisting(tag);
            }}
          />
        </div>
        <Textarea
          label="Description"
          hint="What the tag is for. Agents read it before tagging."
          maxLength={500}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={create.isPending}>
            Create tag
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
