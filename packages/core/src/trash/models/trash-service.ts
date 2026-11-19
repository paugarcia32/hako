import type { TrashSelection } from "@hako/schemas";
import type { Actor } from "../../auth/models/actor.js";
import type { TrashRetention } from "../../settings/models/trash-retention.js";
import type { TrashListPage } from "./trash-list-page.js";
import type { TrashResult } from "./trash-result.js";
import type { TrashedItemWithContent } from "./trashed-item-with-content.js";
import type { TrashedItemsPage } from "./trashed-items-page.js";

export type TrashService = {
  trash(actor: Actor, ids: string[]): TrashResult;
  // Returns the deletion holding the item, also when it was already in the trash.
  trashOne(actor: Actor, id: string): string;
  list(actor: Actor, cursor?: string): TrashListPage;
  listItems(actor: Actor, deletionId: string, cursor?: string): TrashedItemsPage;
  getItem(actor: Actor, id: string): TrashedItemWithContent;
  restore(actor: Actor, selection: TrashSelection): number;
  purge(actor: Actor, selection: TrashSelection): number;
  empty(actor: Actor): number;
  purgeExpired(): number;
  countExpiring(actor: Actor, retention: Exclude<TrashRetention, "never">): number;
};
