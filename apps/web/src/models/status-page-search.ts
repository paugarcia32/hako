import { ItemSort, SmartViewLayout } from "@hako/schemas";
import type { z } from "zod";
import { ItemPanelSearch } from "./item-panel-search.js";

export const StatusSort = ItemSort.exclude(["relevance"]);
export type StatusSort = z.infer<typeof StatusSort>;

export const StatusPageSearch = ItemPanelSearch.extend({
  layout: SmartViewLayout.optional().catch(undefined),
  sort: StatusSort.optional().catch(undefined),
});
export type StatusPageSearch = z.infer<typeof StatusPageSearch>;
