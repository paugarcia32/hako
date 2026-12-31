import type { ItemListQuery } from "@hako/schemas";
import type { InboxFilter } from "../models/inbox-filter.js";

export function inboxFilterQuery(filter: InboxFilter): ItemListQuery {
  return filter === "all" ? {} : { status: filter };
}
