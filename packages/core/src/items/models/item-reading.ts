import type { ItemRecord } from "@hako/db";
import type { TextReading } from "./text-reading.js";

export type ItemReading = {
  item: ItemRecord;
  unit: "section" | "page";
  // More text may come: a fetch or the OCR of the file has not finished.
  pending: boolean;
  reading: TextReading;
};
