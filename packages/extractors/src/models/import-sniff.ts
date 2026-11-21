import type { CsvProfile } from "@hako/schemas";

export type ImportSniff = { format: "netscape" } | { format: "csv"; profile: CsvProfile };
