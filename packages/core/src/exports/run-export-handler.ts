import type { JobHandler } from "@hako/jobs";
import { ExportJobPayload } from "@hako/schemas";
import { exportRetentionMs } from "./export-limits.js";
import type { ExportRuntime } from "./models/export-runtime.js";
import { writeExport } from "./write-export.js";

export function createRunExportHandler(deps: ExportRuntime): JobHandler<ExportJobPayload> {
  const { store } = deps;

  return {
    payload: ExportJobPayload,
    visibility: "user",
    cancellable: true,

    async run({ exportId }, ctx) {
      const found = store.exports.findById(exportId);
      if (!found || (found.status !== "queued" && found.status !== "running")) return;
      store.exports.transition(
        exportId,
        ["queued", "running"],
        { status: "running", startedAt: deps.now() },
        deps.now(),
      );

      const out = await deps.files.create(exportId);
      let counts: Awaited<ReturnType<typeof writeExport>>;
      let bytes: number;
      try {
        counts = await writeExport(deps, found.format, found.scope, out, ctx);
        bytes = await out.commit();
      } catch (err) {
        await out.discard();
        throw err;
      }
      const now = deps.now();
      const done = store.exports.transition(
        exportId,
        ["running"],
        {
          status: "done",
          bytes,
          ...counts,
          finishedAt: now,
          expiresAt: new Date(now.getTime() + exportRetentionMs),
        },
        now,
      );
      // Cancelled while the last bytes were written.
      if (!done) await deps.files.remove(exportId);
      else ctx.log.info({ exportId, format: found.format, bytes, ...counts }, "export done");
    },

    onFailed({ exportId }, failure, repos) {
      const now = deps.now();
      repos.exports.transition(
        exportId,
        ["queued", "running"],
        { status: "failed", errorCode: failure.code, finishedAt: now },
        now,
      );
    },
  };
}
