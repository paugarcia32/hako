import type { CreateSmartView, SmartViewCounts, UpdateSmartView } from "@hako/schemas";
import type { Logger } from "pino";
import type { Actor } from "../../auth/models/actor.js";
import type { SmartViewDetails } from "./smart-view-details.js";

export type SmartViewService = {
  list(): SmartViewDetails[];
  get(id: string): SmartViewDetails;
  create(actor: Actor, input: CreateSmartView): SmartViewDetails;
  update(actor: Actor, id: string, input: UpdateSmartView): SmartViewDetails;
  delete(actor: Actor, id: string): void;
  reorder(actor: Actor, ids: string[]): SmartViewDetails[];
  counts(log: Logger): SmartViewCounts;
  seedDefaults(actor: Actor): void;
};
