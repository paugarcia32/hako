import { ValidationError } from "@hako/errors";
import type { ImportSniff } from "../models/import-sniff.js";
import { detectCsvProfile } from "./csv-profiles.js";
import { decodeImportBytes } from "./decode-import-bytes.js";
import { readCsvHeader } from "./read-csv.js";

const pdfSignature = [0x25, 0x50, 0x44, 0x46, 0x2d];

function sniffNetscape(text: string): ImportSniff | undefined {
  const isNetscape =
    /^\s*<!DOCTYPE\s+NETSCAPE-Bookmark-file-1/i.test(text) ||
    (/<DL\b/i.test(text) && /<A\s[^>]*\bHREF\s*=/i.test(text));
  return isNetscape ? { format: "netscape" } : undefined;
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
    const sniffers = isCsvName ? [sniffCsv, sniffNetscape] : [sniffNetscape, sniffCsv];
    for (const sniff of sniffers) {
      const result = sniff(text);
      if (result) return result;
    }
  }
  throw new ValidationError("import_unrecognized", "This file is not a supported bookmarks file");
}
