import { ItemSort, SmartViewLayout } from "@hako/schemas";
import { z } from "zod";

export const StatusSort = ItemSort.exclude(["relevance"]);
export type StatusSort = z.infer<typeof StatusSort>;

export const StatusPageSearch = z.object({
  layout: SmartViewLayout.optional().catch(undefined),
  sort: StatusSort.optional().catch(undefined),
});
export type StatusPageSearch = z.infer<typeof StatusPageSearch>;
