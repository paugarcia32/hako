import type { JobRequest } from "@hako/jobs";

export const readImportJobType = "read_import";
export const runImportJobType = "run_import";
export const cleanupImportsJobType = "cleanup_imports";
// Imported items are fetched after everything else.
export const importFetchPriority = -1;

export function readImportJob(importId: string): JobRequest {
  return {
    type: readImportJobType,
    payload: { importId },
    dedupeKey: `${readImportJobType}:${importId}`,
    target: { kind: "import", id: importId },
  };
}

export function runImportJob(importId: string): JobRequest {
  return {
    type: runImportJobType,
    payload: { importId },
    dedupeKey: `${runImportJobType}:${importId}`,
    target: { kind: "import", id: importId },
  };
}

export function cleanupImportsJob(runAt?: Date): JobRequest {
  return {
    type: cleanupImportsJobType,
    payload: {},
    dedupeKey: cleanupImportsJobType,
    ...(runAt && { runAt }),
  };
}
