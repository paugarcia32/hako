import type { TagSummary } from "@hako/schemas";
import { cx, TagChip, TagOriginIcon } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { creatorName } from "../../lib/tag-labels.js";
import type { TagRename } from "../../models/tag-rename.js";

type Props = {
  tag: TagSummary;
  editing: boolean;
  rename: TagRename;
  onAccept(): void;
  onReject(): void;
};

export function TagNameCell({ tag, editing, rename, onAccept, onReject }: Props) {
  const agent = creatorName(tag);

  if (editing) {
    return (
      <input
        ref={rename.field}
        aria-label={`Rename ${tag.name}`}
        aria-invalid={rename.error ? true : undefined}
        disabled={rename.busy}
        maxLength={64}
        value={rename.name}
        onChange={(e) => rename.change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") void rename.save();
          if (e.key === "Escape") {
            e.preventDefault();
            rename.stop();
          }
        }}
        onBlur={() => {
          if (!rename.error) void rename.save();
        }}
        className={cx(
          "h-control-sm w-full min-w-0 rounded-sm border bg-surface px-2 text-primary text-sm outline-none",
          rename.error ? "border-danger" : "border-focus-ring",
        )}
      />
    );
  }

  return (
    <>
      {tag.status === "suggested" ? (
        <TagChip label={tag.name} variant="suggested" onAccept={onAccept} onReject={onReject} />
      ) : (
        <Link
          to="/tags/$tagName"
          params={{ tagName: tag.name }}
          className="min-w-0 no-underline hover:opacity-80"
        >
          <TagChip label={tag.name} />
        </Link>
      )}
      {agent && <TagOriginIcon agent={agent} />}
    </>
  );
}
