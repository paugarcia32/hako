export const feedKinds = ["rss", "atom", "json", "youtube"] as const;
export type FeedKind = (typeof feedKinds)[number];
