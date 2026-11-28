import type { ItemRecord } from "@hako/db";

export function defaultTitle(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "");
}

export function isUntitled(item: Pick<ItemRecord, "title" | "titleSource" | "url">): boolean {
  return (
    item.titleSource === "default" &&
    item.url !== undefined &&
    item.title === defaultTitle(item.url)
  );
}
