import { ValidationError } from "@hako/errors";
import { z } from "zod";
import type { ImportSniff } from "../models/import-sniff.js";
import { PinboardBookmark } from "../models/pinboard-bookmark.js";
import { detectCsvProfile } from "./csv-profiles.js";
import { decodeImportBytes } from "./decode-import-bytes.js";
import { urlListLines } from "./parse-url-list.js";
import { readCsvHeader } from "./read-csv.js";

const PinboardExport = z.array(PinboardBookmark).min(1);

const pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2d];

function sniffNetscape(text: string): ImportSniff | undefined {
  const isNetscape =
    /^\s*<!DOCTYPE\s+NETSCAPE-Bookmark-file-1/i.test(text) ||
    (/<DL\b/i.test(text) && /<A\s[^>]*\bHREF\s*=/i.test(text));
  return isNetscape ? { format: "netscape" } : undefined;
}

function sniffPinboard(text: string): ImportSniff | undefined {
  if (!text.trimStart().startsWith("[")) return undefined;
  try {
    return PinboardExport.safeParse(JSON.parse(text)).success ? { format: "pinboard" } : undefined;
  } catch {
    // Text that is not JSON is not a Pinboard export; the other formats get their turn.
    return undefined;
  }
}

function sniffUrlList(text: string): ImportSniff | undefined {
  const lines = urlListLines(text);
  const urls = lines.filter((line) => /^https?:\/\//i.test(line));
  return urls.length > 0 && urls.length * 2 > lines.length ? { format: "urls" } : undefined;
}

function sniffCsv(text: string): ImportSniff | undefined {
  let header: string[] | undefined;
  try {
    header = readCsvHeader(text);
  } catch {
    // A header csv-parse cannot read means this is not a CSV file.
    return undefined;
  }
  const profile = header ? detectCsvProfile(header) : undefined;
  return profile ? { format: "csv", profile } : undefined;
}

export function sniffImportFormat(bytes: Uint8Array, filename: string): ImportSniff {
  const text = pdfSignature.every((byte, i) => bytes[i] === byte)
    ? undefined
    : decodeImportBytes(bytes);
  if (text !== undefined) {
    const isCsvName = filename.toLowerCase().endsWith(".csv");
    const sniffers = isCsvName
      ? [sniffCsv, sniffNetscape, sniffPinboard, sniffUrlList]
      : [sniffNetscape, sniffPinboard, sniffCsv, sniffUrlList];
    for (const sniff of sniffers) {
      const result = sniff(text);
      if (result) return result;
    }
  }
  throw new ValidationError("import_unrecognized", "This file is not a supported bookmarks file");
}
