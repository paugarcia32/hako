import { z } from "zod";

export const smartViewIcons = [
  "filter",
  "inbox",
  "layers",
  "archive",
  "folder",
  "tag",
  "link",
  "article",
  "video",
  "pdf",
  "book",
  "note",
  "rss",
  "agent",
  "sparkle",
  "user",
  "clock",
  "activity",
  "play",
  "key",
  "search",
  "checkCircle",
  "warning",
] as const;
export const SmartViewIcon = z.enum(smartViewIcons);
export type SmartViewIcon = z.infer<typeof SmartViewIcon>;
