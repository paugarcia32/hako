import type { ActivityData } from "./activity-data.js";
import type { ActivityTargetKind } from "./activity-target-kind.js";

export type ActivityRecord = {
  id: string;
  actor: string;
  action: string;
  targetKind: ActivityTargetKind;
  targetId: string;
  data: ActivityData;
  operationId: string;
  createdAt: Date;
};
