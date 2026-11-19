import type { SmartViewDetails } from "@hako/core/smart-views";
import { type SmartView, SmartViewColor, SmartViewIcon } from "@hako/schemas";

export function toSmartView(view: SmartViewDetails): SmartView {
  return {
    id: view.id,
    name: view.name,
    query: view.query,
    // Stored as text; a value no longer in the enums falls back to the defaults.
    icon: SmartViewIcon.catch("filter").parse(view.icon),
    color: SmartViewColor.catch("neutral").parse(view.color),
    layout: view.layout,
    sort: view.sort,
    groupBy: view.groupBy,
    position: view.position,
    brokenRefs: view.brokenRefs,
    createdAt: view.createdAt.toISOString(),
    updatedAt: view.updatedAt.toISOString(),
  };
}
