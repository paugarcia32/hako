import type { Repositories } from "@hako/db";

export const archiveFallbackKey = "fetch.archiveFallback";

// Off unless the user turns it on: it sends the address of unreadable pages to archive.org.
export function readArchiveFallback(repos: Pick<Repositories, "settings">): boolean {
  return repos.settings.get(archiveFallbackKey) === true;
}
