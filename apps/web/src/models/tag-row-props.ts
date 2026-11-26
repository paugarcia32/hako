import type { TagSummary } from "@hako/schemas";

export type TagRowProps = {
  tag: TagSummary;
  selected: boolean;
  active: boolean;
  renaming: boolean;
  onSelectedChange(selected: boolean): void;
  onFocus(): void;
  onRenamingChange(renaming: boolean): void;
  onRename(name: string): Promise<unknown>;
  onSaveDescription(description: string): Promise<unknown>;
  onMerge(): void;
  onMergeInto(existing: { id: string; name: string }): void;
  onDelete(): void;
  onAccept(): void;
  onReject(): void;
};
