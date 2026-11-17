import type { ActivityData } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";

export type ActivityEntry = {
  actor: Actor;
  action: string;
  targetType: "item" | "project" | "tag";
  targetId: string;
  data: ActivityData;
};
