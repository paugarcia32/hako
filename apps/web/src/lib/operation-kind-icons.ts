import type { OperationKind } from "@hako/schemas";
import type { IconName } from "@hako/ui";

export const operationKindIcons: Record<OperationKind, IconName> = {
  save: "inbox",
  note: "note",
  tag: "tag",
  move: "move",
  merge: "merge",
  archive: "archive",
  other: "activity",
};
