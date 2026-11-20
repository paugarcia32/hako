import type { FeedWithUnread } from "@hako/db";
import type { Actor } from "../../auth/models/actor.js";
import type { FeedChanges } from "./feed-changes.js";
import type { FeedDiscovery } from "./feed-discovery.js";
import type { FeedList } from "./feed-list.js";
import type { OpmlImport } from "./opml-import.js";
import type { SubscribeInput } from "./subscribe-input.js";

export type FeedService = {
  discover(actor: Actor, url: string): Promise<FeedDiscovery[]>;
  list(): FeedList;
  get(id: string): FeedWithUnread;
  subscribe(actor: Actor, input: SubscribeInput): Promise<FeedWithUnread>;
  update(actor: Actor, id: string, changes: FeedChanges): Promise<FeedWithUnread>;
  unsubscribe(actor: Actor, id: string): void;
  refresh(actor: Actor, id: string): void;
  refreshAll(actor: Actor): number;
  exportOpml(): string;
  importOpml(actor: Actor, xml: string): OpmlImport;
};
