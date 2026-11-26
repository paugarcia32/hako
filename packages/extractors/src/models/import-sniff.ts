import type { CsvProfile } from "@hako/schemas";

export type ImportSniff =
  | { format: "netscape" }
  | { format: "pinboard" }
  | { format: "urls" }
  | { format: "csv"; profile: CsvProfile };
