import type { IconName } from "@hako/ui";

export type ItemActionId = "read" | "unarchive" | "archive" | "move" | "tag" | "delete";

export type ItemActionEntry = {
  id: ItemActionId;
  label: string;
  icon: IconName;
  kbd?: string;
};
