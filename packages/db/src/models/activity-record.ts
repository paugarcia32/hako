import type { ActivityData } from "./activity-data.js";

export type ActivityRecord = {
  id: string;
  actor: string;
  action: string;
  targetType: string;
  targetId: string;
  data: ActivityData;
  createdAt: Date;
};
