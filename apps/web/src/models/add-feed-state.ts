import type { DiscoveredFeed, FeedNotFoundDetails } from "@hako/schemas";

export type AddFeedState =
  | { kind: "idle" }
  | { kind: "searching" }
  | { kind: "found"; feeds: DiscoveredFeed[]; host: string }
  | { kind: "not_found"; details: FeedNotFoundDetails; message: string }
  | { kind: "error"; message: string };
