import type { FeedEntry } from "@hako/schemas";

export type EntryDayGroup = {
  key: "today" | "yesterday" | "earlier";
  label: string;
  entries: FeedEntry[];
};
