import type { ShareCacheStorage } from "../models/share-cache-storage.js";
import type { SharedContent } from "../models/shared-content.js";

// Must match `shareCache` and the pending path in public/sw.js.
const shareCacheName = "hako-share";

function pendingShareUrl(key: string, origin: string): string {
  return new URL(`/share/pending/${key}`, origin).href;
}

function textField(form: FormData, name: string): string | undefined {
  const value = form.get(name);
  return typeof value === "string" ? value : undefined;
}

function sharedFiles(form: FormData): File[] {
  return form
    .getAll("files")
    .filter((value): value is File => value instanceof File && value.name !== "");
}

export async function takePendingShare(
  cacheStorage: ShareCacheStorage,
  origin: string,
  key: string,
): Promise<SharedContent | undefined> {
  const cache = await cacheStorage.open(shareCacheName);
  const url = pendingShareUrl(key, origin);
  const response = await cache.match(url);
  if (!response) return undefined;
  const form = await response.formData();
  await cache.delete(url);
  return {
    title: textField(form, "title"),
    text: textField(form, "text"),
    url: textField(form, "url"),
    files: sharedFiles(form),
  };
}
