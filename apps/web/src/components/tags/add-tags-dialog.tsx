import { Button, Dialog, Input } from "@hako/ui";
import { type FormEvent, useEffect, useState } from "react";
import { parseTags } from "../../lib/parse-tags.js";
import { SimilarTagsHint } from "./similar-tags-hint.js";

type Props = {
  open: boolean;
  description: string;
  busy?: boolean;
  onClose(): void;
  onAdd(tags: string[]): void;
};

export function AddTagsDialog({ open, description, busy, onClose, onAdd }: Props) {
  const [text, setText] = useState("");
  const tags = parseTags(text);

  useEffect(() => {
    if (open) setText("");
  }, [open]);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (tags.length > 0) onAdd(tags);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title="Add tags"
      description={description}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Input
            aria-label="Tags"
            placeholder="Tags, separated by commas"
            value={text}
            autoFocus
            onChange={(e) => setText(e.target.value)}
          />
          <SimilarTagsHint
            name={tags.at(-1) ?? ""}
            exclude={tags.slice(0, -1)}
            onPick={(tag) => setText([...tags.slice(0, -1), tag.name].join(", "))}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={tags.length === 0} loading={busy}>
            Add
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
