import type { CsvProfile } from "@hako/schemas";
import type { CsvHeaderRule } from "../models/csv-header-rule.js";

const rules: readonly CsvHeaderRule[] = [
  { profile: "raindrop", required: ["url", "excerpt", "folder"] },
  { profile: "pocket", required: ["url", "time_added"] },
  { profile: "instapaper", required: ["url", "selection", "timestamp"] },
  { profile: "readwise", required: ["url", "document tags", "saved date"] },
  { profile: "generic", required: ["url"] },
];

export function detectCsvProfile(header: readonly string[]): CsvProfile | undefined {
  return rules.find((rule) => rule.required.every((column) => header.includes(column)))?.profile;
}
