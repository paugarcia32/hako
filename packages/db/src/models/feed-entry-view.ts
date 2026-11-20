export const feedEntryViews = ["unread", "all", "dismissed"] as const;
export type FeedEntryView = (typeof feedEntryViews)[number];
