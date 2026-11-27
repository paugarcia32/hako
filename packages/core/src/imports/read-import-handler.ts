import type { ImportFormat, Repositories } from "@hako/db";
import { AppError } from "@hako/errors";
import {
  decodeImportBytes,
  type ParsedEntry,
  parseImportCsv,
  parseNetscape,
  parsePinboard,
  parseUrlList,
} from "@hako/extractors";
import type { JobHandler } from "@hako/jobs";
import { ImportJobPayload } from "@hako/schemas";
import { ValidationError } from "../errors.js";
import { maxImportEntries } from "./import-limits.js";
import { buildImportPreview } from "./import-preview.js";
import type { ImportRuntime } from "./models/import-runtime.js";
import { toImportEntries } from "./to-import-entries.js";

const parsers = {
  netscape: parseNetscape,
  csv: (text) => parseImportCsv(text).entries,
  pinboard: parsePinboard,
  urls: parseUrlList,
} as const satisfies Record<ImportFormat, (text: string) => ParsedEntry[]>;

function parse(format: ImportFormat, bytes: Uint8Array): ParsedEntry[] {
  const text = decodeImportBytes(bytes);
  if (text === undefined) {
    throw new ValidationError("import_unrecognized", "This file is not a supported bookmarks file");
  }
  return parsers[format](text);
}

// Reads the uploaded file into one row per entry and works out the preview. Nothing is
// created in the library until the user starts the import.
export function createReadImportHandler(deps: ImportRuntime): JobHandler<ImportJobPayload> {
  const { store } = deps;

  function markFailed(repos: Repositories, importId: string, code: string) {
    repos.imports.transition(
      importId,
      ["reading"],
      { status: "failed", errorCode: code, finishedAt: deps.now() },
      deps.now(),
    );
  }

  function fail(importId: string, code: string) {
    markFailed(store, importId, code);
    return deps.files.remove(importId);
  }

  return {
    payload: ImportJobPayload,
    visibility: "user",

    async run({ importId }, { log, progress }) {
      const found = store.imports.findById(importId);
      if (found?.status !== "reading") return;
      progress({ step: "import.read" });
      const bytes = await deps.files.read(importId);
      if (!bytes) {
        await fail(importId, "import_file_missing");
        return;
      }
      let parsed: ParsedEntry[];
      try {
        parsed = parse(found.format, bytes);
      } catch (err) {
        if (!(err instanceof AppError)) throw err;
        await fail(importId, err.code);
        return;
      }
      if (parsed.length === 0) {
        await fail(importId, "import_empty");
        return;
      }
      if (parsed.length > maxImportEntries) {
        await fail(importId, "import_too_many_entries");
        return;
      }
      progress({ step: "import.read", total: parsed.length });
      const ready = store.transaction((repos) => {
        const entries = toImportEntries(repos, deps, importId, parsed);
        repos.imports.deleteEntries(importId);
        repos.imports.insertEntries(entries);
        const preview = buildImportPreview(parsed, entries);
        return repos.imports.transition(
          importId,
          ["reading"],
          { status: "ready", preview },
          deps.now(),
        );
      });
      if (ready) log.info({ importId, entries: parsed.length }, "import file read");
    },

    // The file stays for the imports cleanup: a sync hook cannot remove it.
    onFailed({ importId }, _failure, repos) {
      markFailed(repos, importId, "import_read_failed");
    },
  };
}
