import type { TagSummary } from "@hako/schemas";
import { Button, cx, IconButton, TagOriginIcon } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { existingTagOf } from "../../lib/existing-tag.js";
import { creatorName } from "../../lib/tag-labels.js";

type Props = {
  tag: TagSummary;
  editing: boolean;
  onEditingChange(editing: boolean): void;
  onRename(name: string): Promise<unknown>;
  onMergeInto(existing: { id: string; name: string }): void;
  onAccept(): void;
  onReject(): void;
};

const inlineFieldClass =
  "h-7 w-full min-w-0 rounded-sm border border-focus-ring bg-surface px-2 text-primary text-sm outline-none";

export function TagNameCell({
  tag,
  editing,
  onEditingChange,
  onRename,
  onMergeInto,
  onAccept,
  onReject,
}: Props) {
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState<string>();
  const [existing, setExisting] = useState<{ id: string; name: string }>();
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  // Opened from a menu, the field must wait for the menu to finish handing focus back.
  useEffect(() => {
    if (!editing) return;
    const timer = setTimeout(() => {
      field.current?.focus();
      field.current?.select();
    });
    return () => clearTimeout(timer);
  }, [editing]);
  const agent = creatorName(tag);
  const suggested = tag.status === "suggested";

  function stop() {
    setName(tag.name);
    setError(undefined);
    setExisting(undefined);
    onEditingChange(false);
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed || trimmed === tag.name) {
      stop();
      return;
    }
    setBusy(true);
    try {
      await onRename(trimmed);
      stop();
    } catch (err) {
      const taken = existingTagOf(err);
      setExisting(taken);
      setError(taken ? `A tag named ${taken.name} already exists` : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (editing) {
    return (
      <span className="flex min-w-0 flex-1 flex-col gap-1 py-1">
        <input
          ref={field}
          aria-label={`Rename ${tag.name}`}
          aria-invalid={error ? true : undefined}
          disabled={busy}
          maxLength={64}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setError(undefined);
            setExisting(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") void save();
            if (e.key === "Escape") {
              e.preventDefault();
              stop();
            }
          }}
          onBlur={() => {
            if (!error) void save();
          }}
          className={cx(inlineFieldClass, error && "border-danger")}
        />
        {error && (
          <span role="alert" className="flex flex-wrap items-center gap-2 text-danger text-xs">
            {error}
            {existing && (
              <Button
                variant="link"
                size="sm"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  stop();
                  onMergeInto(existing);
                }}
              >
                Merge into {existing.name}
              </Button>
            )}
          </span>
        )}
      </span>
    );
  }

  return (
    <>
      <Link
        to="/tags/$tagName"
        params={{ tagName: tag.name }}
        className={cx(
          "min-w-0 truncate no-underline hover:underline",
          suggested ? "text-tertiary" : "text-primary",
        )}
      >
        {tag.name}
      </Link>
      {agent && <TagOriginIcon agent={agent} />}
      {suggested && (
        <span className="flex shrink-0 items-center gap-0.5">
          <span className="text-tertiary text-xs">Suggested</span>
          <IconButton icon="check" label={`Accept ${tag.name}`} size="sm" onClick={onAccept} />
          <IconButton icon="x" label={`Reject ${tag.name}`} size="sm" onClick={onReject} />
        </span>
      )}
    </>
  );
}
