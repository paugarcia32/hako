import type { ItemType } from "@hako/db";
import type { JobRequest } from "@hako/jobs";
import { processFileJob, processFileJobType } from "../files/file-jobs.js";
import { fetchItemJob, fetchItemJobType } from "./fetch-item-job.js";

// The job that reads an item's content: links are fetched, files are processed. Every path that
// (re)reads an item goes through here, so a file never waits on a fetch that skips it.
export function contentJobFor(item: { id: string; type: ItemType }): JobRequest {
  return item.type === "file" ? processFileJob(item.id) : fetchItemJob(item.id);
}

export function contentJobTypeOf(type: ItemType): string {
  return type === "file" ? processFileJobType : fetchItemJobType;
}
