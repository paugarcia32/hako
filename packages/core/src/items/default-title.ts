import type { ItemRecord } from "@hako/db";

export function defaultTitle(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "");
}

// A title the user typed stays theirs even if it looks like the URL.
export function isUntitled(item: Pick<ItemRecord, "title" | "titleSource" | "url">): boolean {
  return (
    item.titleSource === "default" &&
    item.url !== undefined &&
    item.title === defaultTitle(item.url)
  );
}
