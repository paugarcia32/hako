import type { IconName } from "../models/icon-name.js";
import type { ItemTypeName } from "../models/item-type-name.js";

export const itemTypeLook: Record<ItemTypeName, { icon: IconName; label: string }> = {
  link: { icon: "link", label: "Link" },
  article: { icon: "article", label: "Article" },
  video: { icon: "video", label: "Video" },
  pdf: { icon: "pdf", label: "PDF" },
  post: { icon: "tweet", label: "Post" },
  file: { icon: "file", label: "File" },
};
