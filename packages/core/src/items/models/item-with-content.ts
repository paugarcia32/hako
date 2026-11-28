import type { ItemContentRecord, ItemRecord, ItemTranscriptRecord, JobRecord } from "@hako/db";

export type ItemWithContent = {
  item: ItemRecord;
  content?: ItemContentRecord;
  transcript?: ItemTranscriptRecord;
  fetchJob?: JobRecord;
};
