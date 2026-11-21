import type { MediaKind } from "./media-kind.js";

export type ResultFields = {
  title?: string | undefined;
  description?: string | undefined;
  siteName?: string | undefined;
  imageUrl?: string | undefined;
  faviconUrl?: string | undefined;
  contentMd?: string | undefined;
  kind?: MediaKind | undefined;
  durationSeconds?: number | undefined;
};
