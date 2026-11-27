import type { ActivityData, ActivityTargetKind } from "@hako/db";
import type { ActivityAction } from "./activity-action.js";

export type ActivityEntry = {
  action: ActivityAction;
  targetKind: ActivityTargetKind;
  targetId: string;
  data: ActivityData;
};
