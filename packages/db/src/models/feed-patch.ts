import type { FeedRow } from "./feed-row.js";

// Keys set to undefined are cleared; keys left out are kept.
export type FeedPatch = Partial<Omit<FeedRow, "id" | "createdBy" | "createdAt">>;
