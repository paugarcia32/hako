import type { ItemContentRecord, ItemRecord, ItemTranscriptRecord, JobRecord } from "@hako/db";

export type ItemWithContent = {
  item: ItemRecord;
  content?: ItemContentRecord;
  transcript?: ItemTranscriptRecord;
  // The item's latest fetch job, while the job cleanup has not removed it yet.
  fetchJob?: JobRecord;
};
