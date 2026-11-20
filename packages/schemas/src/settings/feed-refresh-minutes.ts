import { z } from "zod";

export const feedRefreshChoices = [15, 30, 60, 180, 720] as const;

export const FeedRefreshMinutes = z.union([
  z.literal(15),
  z.literal(30),
  z.literal(60),
  z.literal(180),
  z.literal(720),
]);
export type FeedRefreshMinutes = z.infer<typeof FeedRefreshMinutes>;
