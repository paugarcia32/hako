import type { TagSummary } from "@hako/schemas";
import { Button } from "@hako/ui";
import { useState } from "react";

type Props = { tag: TagSummary; onSave(description: string): Promise<unknown> };

export function TagDescriptionCell({ tag, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(tag.description ?? "");
  const [error, setError] = useState<string>();

  function stop() {
    setValue(tag.description ?? "");
    setError(undefined);
    setEditing(false);
  }

  async function save() {
    const trimmed = value.trim();
    if (trimmed === (tag.description ?? "")) {
      stop();
      return;
    }
    try {
      await onSave(trimmed);
      setEditing(false);
    } catch {
      setError("Couldn't save the description");
    }
  }

  if (editing) {
    return (
      <span className="flex flex-col gap-1 py-1">
        <input
          aria-label={`Description of ${tag.name}`}
          // biome-ignore lint/a11y/noAutofocus: the field opens because the user asked to edit.
          autoFocus
          maxLength={500}
          value={value}
          placeholder="What is this tag for?"
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void save();
            if (e.key === "Escape") {
              e.preventDefault();
              stop();
            }
          }}
          onBlur={() => void save()}
          className="h-7 w-full min-w-0 rounded-sm border border-focus-ring bg-surface px-2 text-primary text-sm outline-none placeholder:text-tertiary"
        />
        {error && (
          <span role="alert" className="text-danger text-xs">
            {error}
          </span>
        )}
      </span>
    );
  }

  if (!tag.description) {
    return (
      <Button
        variant="ghost"
        size="sm"
        icon="plus"
        className="-ml-2 font-normal text-tertiary"
        onClick={() => setEditing(true)}
      >
        Add a description
      </Button>
    );
  }

  return (
    <button
      type="button"
      title="Edit description"
      onClick={() => setEditing(true)}
      className="-ml-2 block max-w-full cursor-text truncate rounded-sm px-2 py-0.5 text-left hover:bg-hover"
    >
      {tag.description}
    </button>
  );
}
