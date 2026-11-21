import type { CsvProfile } from "@hako/schemas";
import type { ParsedEntry } from "./parsed-entry.js";

export type ParsedImportCsv = {
  profile: CsvProfile;
  entries: ParsedEntry[];
};
