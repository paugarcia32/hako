import type { ActivityData } from "@hako/db";
import type { ActivityAction } from "./activity-action.js";

export type ActivityEntry = {
  action: ActivityAction;
  targetType: "item" | "project" | "tag" | "smart_view" | "trash" | "settings";
  targetId: string;
  data: ActivityData;
};
