import { z } from "zod";

// Names from the Icon map of @hako/ui that can be picked for a smart view.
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
