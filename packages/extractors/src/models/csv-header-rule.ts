import type { CsvProfile } from "@hako/schemas";

export type CsvHeaderRule = {
  profile: CsvProfile;
  required: readonly string[];
};
