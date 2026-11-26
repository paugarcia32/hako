import type { TagSummary } from "@hako/schemas";
import { Button, Icon } from "@hako/ui";
import { renameConflictText } from "../../lib/tag-list-view.js";
import type { TagRename } from "../../models/tag-rename.js";

type Props = {
  tag: TagSummary;
  rename: TagRename;
  onMergeInto(existing: { id: string; name: string }): void;
};

export function TagRenameConflict({ tag, rename, onMergeInto }: Props) {
  const { existing, error } = rename;
  if (!error) return null;
  if (!existing) {
    return (
      <p
        role="alert"
        className="col-start-2 -col-end-1 flex items-center gap-1 pt-2 text-danger text-xs"
      >
        <Icon name="alert" size="nav" />
        {error}
      </p>
    );
  }
  const text = renameConflictText(tag, existing);
  return (
    <div className="col-start-2 -col-end-1 flex flex-wrap items-center gap-x-3 gap-y-2 pt-2">
      <p role="alert" className="flex items-center gap-1 text-danger text-xs">
        <Icon name="alert" size="nav" />
        {text.taken}
      </p>
      <p className="text-secondary text-xs">{text.offer}</p>
      <Button
        size="sm"
        icon="merge"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          rename.stop();
          onMergeInto(existing);
        }}
      >
        Merge into {existing.name}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        kbd="Esc"
        onMouseDown={(e) => e.preventDefault()}
        onClick={rename.stop}
      >
        Cancel
      </Button>
    </div>
  );
}
