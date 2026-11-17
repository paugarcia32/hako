import type { ItemRecord } from "@hako/db";
import type { CreateItemInput } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { ItemChanges } from "./item-changes.js";
import type { ItemListFilter } from "./item-list-filter.js";
import type { ItemPage } from "./item-page.js";
import type { SavedItem } from "./saved-item.js";

export type ItemService = {
  create(actor: Actor, input: CreateItemInput): SavedItem;
  list(filter: ItemListFilter): ItemPage;
  get(id: string): ItemRecord;
  update(actor: Actor, id: string, changes: ItemChanges): ItemRecord;
  delete(actor: Actor, id: string): void;
};
