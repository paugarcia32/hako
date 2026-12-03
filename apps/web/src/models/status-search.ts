import { ItemStatus, SmartViewLayout } from "@hako/schemas";
import type { z } from "zod";
import { ItemPanelSearch } from "./item-panel-search.js";

export const StatusSearch = ItemPanelSearch.extend({
  status: ItemStatus.optional().catch(undefined),
  layout: SmartViewLayout.optional().catch(undefined),
});
export type StatusSearch = z.infer<typeof StatusSearch>;
