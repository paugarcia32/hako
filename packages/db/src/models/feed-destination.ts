export const feedDestinations = ["feeds", "inbox", "project"] as const;
export type FeedDestination = (typeof feedDestinations)[number];
