import type { CsvRecord } from "./csv-record.js";
import type { ParsedEntry } from "./parsed-entry.js";

export type CsvRowReader = (record: CsvRecord) => ParsedEntry | undefined;
