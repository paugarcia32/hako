export const feedRefreshMinutesChoices = [15, 30, 60, 180, 720] as const;

export type FeedRefreshMinutes = (typeof feedRefreshMinutesChoices)[number];
