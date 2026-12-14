export const strategyNames = [
  "page",
  "reddit",
  "hacker_news",
  "github",
  "x",
  "instagram",
  "oembed",
  "metadata",
  "archive",
] as const;
export type StrategyName = (typeof strategyNames)[number];
