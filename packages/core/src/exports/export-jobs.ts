import type { JobRequest } from "@hako/jobs";

export const runExportJobType = "run_export";
export const cleanupExportsJobType = "cleanup_exports";

export function runExportJob(exportId: string): JobRequest {
  return {
    type: runExportJobType,
    payload: { exportId },
    dedupeKey: `${runExportJobType}:${exportId}`,
    target: { kind: "export", id: exportId },
  };
}

export function cleanupExportsJob(runAt?: Date): JobRequest {
  return {
    type: cleanupExportsJobType,
    payload: {},
    dedupeKey: cleanupExportsJobType,
    ...(runAt && { runAt }),
  };
}
