import type { CsvProfile, ImportSummary } from "@hako/schemas";
import type { ImportSource, ImportSourceId } from "../models/import-source.js";

const browser: ImportSource = {
  id: "browser",
  label: "Browser bookmarks",
  hint: "HTML export from Chrome, Firefox, Safari or Edge",
  accept: ".html,.htm",
};

// TODO(import-hako): a card for restoring another Hako's export archive.
export const importSources: ImportSource[] = [
  browser,
  {
    id: "pocket",
    label: "Pocket",
    hint: "The CSV from Pocket's export page",
    accept: ".csv",
  },
  {
    id: "raindrop",
    label: "Raindrop.io",
    hint: "CSV or HTML export, with collections",
    accept: ".csv,.html,.htm",
  },
  {
    id: "pinboard",
    label: "Pinboard",
    hint: "JSON export, with tags and notes",
    accept: ".json",
  },
  {
    id: "instapaper",
    label: "Instapaper",
    hint: "The CSV from Instapaper's export page",
    accept: ".csv",
  },
  {
    id: "readwise",
    label: "Readwise Reader",
    hint: "The CSV export of your Reader library",
    accept: ".csv",
  },
  {
    id: "urls",
    label: "A list of URLs",
    hint: "Plain text, one link per line",
    accept: ".txt",
  },
];

export const defaultImportSourceId: ImportSourceId = browser.id;

export function importSourceOf(id: ImportSourceId): ImportSource {
  return importSources.find((source) => source.id === id) ?? browser;
}

const sourceOfProfile: Partial<Record<CsvProfile, ImportSourceId>> = {
  pocket: "pocket",
  raindrop: "raindrop",
  instapaper: "instapaper",
  readwise: "readwise",
};

// The card matching what the server found in the file; the picked one when it fits too, or when
// the file doesn't say (a generic CSV).
export function importSourceFor(
  detected: Pick<ImportSummary, "format" | "csvProfile">,
  current: ImportSourceId,
): ImportSourceId {
  if (detected.format === "pinboard" || detected.format === "urls") return detected.format;
  if (detected.format === "netscape") {
    return current === "browser" || current === "raindrop" ? current : "browser";
  }
  return (detected.csvProfile && sourceOfProfile[detected.csvProfile]) ?? current;
}
