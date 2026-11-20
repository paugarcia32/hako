import type { ItemContentRecord, ItemRecord, JobRecord } from "@hako/db";

export type ItemWithContent = {
  item: ItemRecord;
  content?: ItemContentRecord;
  // The item's latest fetch job, while the job cleanup has not removed it yet.
  fetchJob?: JobRecord;
};
