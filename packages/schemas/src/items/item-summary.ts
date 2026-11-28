import { z } from "zod";
import { ItemFile } from "../files/item-file.js";
import { ItemImage } from "../images/item-image.js";
import { JobError } from "../jobs/job-error.js";
import { NoteCounts } from "../notes/note-counts.js";
import { ProjectRef } from "../projects/project-ref.js";
import { FetchProgress } from "./fetch-progress.js";
import { FetchStatus } from "./fetch-status.js";
import { ItemGroup } from "./item-group.js";
import { ItemStatus } from "./item-status.js";
import { ItemType } from "./item-type.js";
import { SearchSnippet } from "./search-snippet.js";
import { SourceFeedRef } from "./source-feed-ref.js";

export const ItemSummary = z.object({
  id: z.string(),
  // Absent for file items.
  url: z.string().optional(),
  title: z.string(),
  // The title is still the URL: nothing (no fetch, no person) has named the item yet.
  untitled: z.boolean(),
  type: ItemType,
  status: ItemStatus,
  project: ProjectRef.optional(),
  tags: z.array(z.string()),
  suggestedTags: z.array(z.string()),
  createdBy: z.string(),
  // Name of the API key that saved the item; absent for items you saved.
  agentName: z.string().optional(),
  sourceFeed: SourceFeedRef.optional(),
  fetchStatus: FetchStatus,
  fetchError: z.string().optional(),
  // Only while `fetchStatus` is `pending` and the content job is not finished.
  fetchProgress: FetchProgress.optional(),
  // Only when `fetchStatus` is `failed` and the content job is still around.
  fetchFailure: JobError.optional(),
  // How the content was obtained: `page`, `reddit`, `oembed`, `metadata`, `archive`…
  fetchedVia: z.string().optional(),
  description: z.string().optional(),
  siteName: z.string().optional(),
  faviconUrl: z.string().optional(),
  // The remote image the fetch found; `image` is Hako's stored copy.
  imageUrl: z.string().optional(),
  durationSeconds: z.number().int().nonnegative().optional(),
  wordCount: z.number().int().nonnegative().optional(),
  image: ItemImage.optional(),
  file: ItemFile.optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  readAt: z.iso.datetime().optional(),
  archivedAt: z.iso.datetime().optional(),
  // Only present when the item has notes.
  noteCounts: NoteCounts.optional(),
  snippets: z.array(SearchSnippet).optional(),
  group: ItemGroup.optional(),
});
export type ItemSummary = z.infer<typeof ItemSummary>;
