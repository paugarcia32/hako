import type { EditableField, ItemRecord } from "@hako/db";
import type { CreateItemInput, ItemStatusCounts } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { ItemChanges } from "./item-changes.js";
import type { ItemListFilter } from "./item-list-filter.js";
import type { ItemPage } from "./item-page.js";
import type { ItemWithContent } from "./item-with-content.js";
import type { RefetchResult } from "./refetch-result.js";
import type { SavedItem } from "./saved-item.js";

export type ItemService = {
  create(actor: Actor, input: CreateItemInput): SavedItem;
  list(filter: ItemListFilter): ItemPage;
  // Live items only, per status and in total.
  statusCounts(): ItemStatusCounts;
  get(id: string): ItemRecord;
  getWithContent(id: string): ItemWithContent;
  update(actor: Actor, id: string, changes: ItemChanges): ItemRecord;
  refetch(actor: Actor, id: string): ItemRecord;
  // Live items only; unknown or trashed ids come back in `ignored`.
  refetchMany(actor: Actor, ids: string[]): RefetchResult;
  // Pasted markdown becomes the item's content; a refetch never replaces it.
  setContent(actor: Actor, id: string, markdown: string): ItemRecord;
  // "Use the fetched value": the fields stop being edited and the item is fetched again.
  resetFields(actor: Actor, id: string, fields: EditableField[]): ItemRecord;
};
