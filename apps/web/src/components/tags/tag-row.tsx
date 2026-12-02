import { Button, Checkbox, cx, IconButton, Menu, RollingNumber, useRowFold } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { dayLabel } from "../../lib/day-label.js";
import { tagRowGridClassName } from "../../lib/tag-row-grid.js";
import { useTagRename } from "../../lib/use-tag-rename.js";
import type { TagRowProps } from "../../models/tag-row-props.js";
import { TagDescriptionCell } from "./tag-description-cell.js";
import { TagNameCell } from "./tag-name-cell.js";
import { TagRenameConflict } from "./tag-rename-conflict.js";

export function TagRow({
  tag,
  selected,
  active,
  renaming,
  onSelectedChange,
  onFocus,
  onRenamingChange,
  onRename,
  onSaveDescription,
  onMerge,
  onMergeInto,
  onDelete,
  onAccept,
  onReject,
  fold,
  glow,
  onGlowEnd,
}: TagRowProps) {
  const row = useRowFold<HTMLLIElement>(fold);
  const rename = useTagRename({
    tag,
    editing: renaming,
    onEditingChange: onRenamingChange,
    onRename,
  });
  return (
    <li
      ref={row.ref}
      inert={row.inert}
      onFocus={onFocus}
      onAnimationEnd={(event) => {
        if (event.animationName === "glow") onGlowEnd?.();
      }}
      className={cx(
        tagRowGridClassName,
        "group/tag rounded-md px-3 fold-motion hover:bg-hover",
        row.folded ? "h-0 min-h-0 overflow-hidden py-0 opacity-0" : "min-h-row-height py-1",
        glow && "animate-glow",
        selected && "bg-accent-soft hover:bg-accent-soft",
        active && "bg-hover inset-ring inset-ring-(--border-strong)",
      )}
    >
      <span className="flex">
        <Checkbox
          checked={selected}
          onCheckedChange={onSelectedChange}
          label={`Select ${tag.name}`}
          hideLabel
        />
      </span>
      <div className="flex min-w-0 items-center gap-2">
        <TagNameCell
          tag={tag}
          editing={renaming}
          rename={rename}
          onAccept={onAccept}
          onReject={onReject}
        />
      </div>
      <div className="hidden min-w-0 text-secondary text-sm @2xl:block">
        <TagDescriptionCell
          key={`${tag.id}-${tag.description ?? ""}`}
          tag={tag}
          onSave={onSaveDescription}
        />
      </div>
      <span className="text-right text-secondary text-sm tabular-nums">
        <Link
          to="/tags/$tagName"
          params={{ tagName: tag.name }}
          className="text-secondary no-underline hover:underline"
        >
          <RollingNumber value={tag.itemCount} />
        </Link>
      </span>
      <span className="hidden truncate text-tertiary text-xs @2xl:block">
        {dayLabel(tag.lastUsedAt)}
      </span>
      <div
        className={cx(
          "invisible flex items-center justify-end gap-1 group-focus-within/tag:visible group-hover/tag:visible has-aria-expanded:visible touch:visible",
          active && "visible",
        )}
      >
        <span className="hidden items-center gap-1 @3xl:flex">
          <Button variant="ghost" size="sm" onClick={() => onRenamingChange(true)}>
            Rename
          </Button>
          <Button variant="ghost" size="sm" onClick={onMerge}>
            Merge…
          </Button>
        </span>
        <Menu
          align="end"
          trigger={<IconButton icon="more" label={`${tag.name} actions`} size="sm" />}
          items={[
            { label: "Rename", kbd: "R", onSelect: () => onRenamingChange(true) },
            { label: "Merge into…", icon: "merge", kbd: "M", onSelect: onMerge },
            { type: "separator" },
            { label: "Delete…", icon: "trash", danger: true, onSelect: onDelete },
          ]}
        />
      </div>
      {renaming && <TagRenameConflict tag={tag} rename={rename} onMergeInto={onMergeInto} />}
    </li>
  );
}
