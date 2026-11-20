import { z } from "zod";
import type { FetchJson } from "../models/fetch-json.js";

const Availability = z.object({
  archived_snapshots: z.object({
    closest: z.object({ available: z.boolean(), url: z.string() }).optional(),
  }),
});

// The Wayback Machine's closest snapshot, as the raw page (`id_`) without its toolbar.
export async function findArchivedCopy(
  url: string,
  fetchJson: FetchJson,
): Promise<string | undefined> {
  const answer = Availability.safeParse(
    await fetchJson(`https://archive.org/wayback/available?url=${encodeURIComponent(url)}`),
  );
  const closest = answer.success ? answer.data.archived_snapshots.closest : undefined;
  if (!closest?.available) return undefined;
  return closest.url.replace(/^http:/, "https:").replace(/\/web\/(\d+)\//, "/web/$1id_/");
}
