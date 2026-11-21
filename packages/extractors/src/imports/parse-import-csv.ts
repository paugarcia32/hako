import { ValidationError } from "@hako/errors";
import { ItemStatus } from "@hako/schemas";
import { CsvError } from "csv-parse/sync";
import type { CsvRecord } from "../models/csv-record.js";
import type { CsvRowReader } from "../models/csv-row-reader.js";
import type { ParsedEntry } from "../models/parsed-entry.js";
import type { ParsedImportCsv } from "../models/parsed-import-csv.js";
import { detectCsvProfile } from "./csv-profiles.js";
import {
  blankToUndefined,
  cleanTags,
  isSkippableUrl,
  parseDate,
  parseEpoch,
  splitList,
} from "./import-values.js";
import { readCsvHeader, readCsvRecords } from "./read-csv.js";

function entryOf(record: CsvRecord): ParsedEntry | undefined {
  const url = record.url?.trim();
  if (!url || isSkippableUrl(url)) return undefined;
  return { url, tags: [], folders: [], dropped: {} };
}

function fill(entry: ParsedEntry, fields: Partial<ParsedEntry>): void {
  Object.assign(entry, fields);
}

function pythonList(value: string | undefined): string[] {
  const matches = (value ?? "").matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g);
  return cleanTags([...matches].map((match) => match[1] ?? match[2] ?? ""));
}

function jsonList(value: string | undefined): string[] {
  const text = value?.trim();
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed)
      ? cleanTags(parsed.filter((tag): tag is string => typeof tag === "string"))
      : [];
  } catch {
    // Tags are optional extras; a cell that is not JSON just has none.
    return [];
  }
}

function countLines(value: string | undefined): number | undefined {
  const lines = (value ?? "").split(/\r?\n/).filter((line) => line.trim() !== "");
  return lines.length > 0 ? lines.length : undefined;
}

const readGeneric: CsvRowReader = (record) => {
  const entry = entryOf(record);
  if (!entry) return undefined;
  const status = record.status?.trim().toLowerCase();
  fill(entry, {
    title: blankToUndefined(record.title),
    note: blankToUndefined(record.note),
    description: blankToUndefined(record.description ?? record.excerpt),
    tags: splitList(record.tags, ","),
    folders: splitList(record.folder, "/"),
    addedAt: parseDate(record.created),
    status: ItemStatus.safeParse(status).data,
  });
  return entry;
};

const readRaindrop: CsvRowReader = (record) => {
  const entry = entryOf(record);
  if (!entry) return undefined;
  const folder = blankToUndefined(record.folder);
  fill(entry, {
    title: blankToUndefined(record.title),
    note: blankToUndefined(record.note),
    description: blankToUndefined(record.excerpt),
    imageUrl: blankToUndefined(record.cover),
    tags: splitList(record.tags, ","),
    folders: folder && folder !== "Unsorted" ? [folder] : [],
    addedAt: parseDate(record.created),
  });
  if (record.favorite?.trim().toLowerCase() === "true") entry.dropped.favorite = true;
  const highlights = countLines(record.highlights);
  if (highlights) entry.dropped.highlights = highlights;
  return entry;
};

const readPocket: CsvRowReader = (record) => {
  const entry = entryOf(record);
  if (!entry) return undefined;
  const status = record.status?.trim().toLowerCase();
  fill(entry, {
    title: blankToUndefined(record.title),
    tags: splitList(record.tags, "|"),
    addedAt: parseEpoch(record.time_added),
    status: status === "archive" ? "archived" : status === "unread" ? "inbox" : undefined,
  });
  return entry;
};

const readInstapaper: CsvRowReader = (record) => {
  const entry = entryOf(record);
  if (!entry) return undefined;
  const folder = record.folder?.trim() ?? "";
  fill(entry, {
    title: blankToUndefined(record.title),
    description: blankToUndefined(record.selection),
    tags: jsonList(record.tags),
    addedAt: parseEpoch(record.timestamp),
  });
  if (folder === "Archive") entry.status = "archived";
  else if (folder === "Unread" || folder === "") entry.status = "inbox";
  else if (folder === "Starred") {
    entry.status = "inbox";
    entry.dropped.favorite = true;
  } else {
    entry.status = "inbox";
    entry.folders = [folder];
  }
  return entry;
};

const readwiseStatuses: Record<string, ItemStatus> = {
  archive: "archived",
  later: "inbox",
  new: "inbox",
  shortlist: "inbox",
};

const readReadwise: CsvRowReader = (record) => {
  const location = record.location?.trim().toLowerCase() ?? "";
  if (location === "feed") return undefined;
  const entry = entryOf(record);
  if (!entry) return undefined;
  fill(entry, {
    title: blankToUndefined(record.title),
    tags: pythonList(record["document tags"]),
    addedAt: parseDate(record["saved date"]),
    status: readwiseStatuses[location],
  });
  return entry;
};

const readers = {
  generic: readGeneric,
  raindrop: readRaindrop,
  pocket: readPocket,
  instapaper: readInstapaper,
  readwise: readReadwise,
} as const satisfies Record<ParsedImportCsv["profile"], CsvRowReader>;

export function parseImportCsv(text: string): ParsedImportCsv {
  try {
    const header = readCsvHeader(text);
    const profile = header ? detectCsvProfile(header) : undefined;
    if (!profile) {
      throw new ValidationError(
        "import_unrecognized",
        "This file is not a supported bookmarks file",
      );
    }
    const read = readers[profile];
    const entries = readCsvRecords(text).flatMap((record) => read(record) ?? []);
    return { profile, entries };
  } catch (err) {
    if (err instanceof CsvError) {
      throw new ValidationError(
        "import_unrecognized",
        "This file is not a valid CSV file",
        undefined,
        {
          cause: err,
        },
      );
    }
    throw err;
  }
}
