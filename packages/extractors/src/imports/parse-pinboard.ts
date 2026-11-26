import { ValidationError } from "@hako/errors";
import { z } from "zod";
import type { ParsedEntry } from "../models/parsed-entry.js";
import { PinboardBookmark } from "../models/pinboard-bookmark.js";
import { blankToUndefined, cleanTags, isSkippableUrl, parseDate } from "./import-values.js";

const notPinboard = () =>
  new ValidationError("import_unrecognized", "This file is not a Pinboard export");

export function parsePinboard(text: string): ParsedEntry[] {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (err) {
    throw new ValidationError(
      "import_unrecognized",
      "This file is not a valid JSON file",
      undefined,
      {
        cause: err,
      },
    );
  }
  const parsed = z.array(PinboardBookmark).safeParse(json);
  if (!parsed.success) throw notPinboard();
  return parsed.data.flatMap((bookmark) => {
    const url = bookmark.href.trim();
    if (!url || isSkippableUrl(url)) return [];
    const entry: ParsedEntry = {
      url,
      tags: cleanTags((bookmark.tags ?? "").split(/\s+/)),
      folders: [],
      dropped: {},
    };
    const title = blankToUndefined(bookmark.description);
    if (title) entry.title = title;
    const note = blankToUndefined(bookmark.extended);
    if (note) entry.note = note;
    const addedAt = parseDate(bookmark.time);
    if (addedAt) entry.addedAt = addedAt;
    if (bookmark.toread?.trim().toLowerCase() === "yes") entry.status = "inbox";
    return [entry];
  });
}
