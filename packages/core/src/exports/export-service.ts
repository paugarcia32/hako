import type { ExportRecord, Repositories } from "@hako/db";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, NotFoundError, notFound } from "../errors.js";
import { withOperation } from "../operations/with-operation.js";
import { runExportJob, runExportJobType } from "./export-jobs.js";
import { recentExports } from "./export-limits.js";
import { exportContentTypes, exportFilename } from "./export-names.js";
import type { ExportRuntime } from "./models/export-runtime.js";
import type { ExportService } from "./models/export-service.js";
import type { ExportView } from "./models/export-view.js";

const formatLabels = { html: "HTML", csv: "CSV", hako: "Hako archive" } as const;

export function createExportService(deps: ExportRuntime): ExportService {
  const { store } = deps;

  function requireExport(repos: Repositories, id: string): ExportRecord {
    const found = repos.exports.findById(id);
    if (!found) throw notFound("export", id);
    return found;
  }

  function viewOf(repos: Repositories, record: ExportRecord): ExportView {
    const view: ExportView = { record };
    if (record.scope.kind === "project") {
      const name = repos.projects.findById(record.scope.projectId)?.name;
      if (name) view.projectName = name;
    }
    if (record.status === "running") {
      const job = repos.jobs.latestForTarget(runExportJobType, "export", record.id);
      if (job?.progress) view.progress = job.progress;
    }
    return view;
  }

  return {
    create(actor, { format, scope }) {
      assertLevel(actor, "read");
      return withOperation(deps, actor, `Exported ${formatLabels[format]}`, (op) => {
        const { repos } = op;
        let label: string | undefined;
        if (scope.kind === "project") {
          const project = repos.projects.findById(scope.projectId);
          if (!project) throw notFound("project", scope.projectId);
          label = project.name;
        } else if (scope.kind === "query") {
          label = "view";
        }
        const id = deps.newId();
        const now = deps.now();
        const filename = exportFilename(format, now, label);
        repos.exports.insert({
          id,
          format,
          scope,
          filename,
          createdBy: actorRef(actor),
          createdAt: now,
        });
        recordActivity(op, {
          action: "export.created",
          targetKind: "export",
          targetId: id,
          data: { format, scope, filename },
        });
        deps.enqueue(runExportJob(id), repos.jobs);
        return viewOf(repos, requireExport(repos, id));
      });
    },

    list() {
      return store.exports.listRecent(recentExports).map((record) => viewOf(store, record));
    },

    get(id) {
      return viewOf(store, requireExport(store, id));
    },

    async cancel(actor, id) {
      assertLevel(actor, "read");
      const record = store.transaction((repos) => {
        const current = requireExport(repos, id);
        const now = deps.now();
        const job = repos.jobs.latestForTarget(runExportJobType, "export", id);
        if (
          !repos.exports.transition(
            id,
            ["queued", "running"],
            { status: "cancelled", finishedAt: now },
            now,
          )
        ) {
          throw new ConflictError("export_finished", "This export has already finished", {
            id,
            status: current.status,
          });
        }
        if (job?.status === "queued") repos.jobs.cancel(job.id, now);
        else if (job?.status === "running") repos.jobs.requestCancel(job.id, now);
        return requireExport(repos, id);
      });
      return viewOf(store, record);
    },

    async download(id) {
      const record = requireExport(store, id);
      if (record.status === "expired") {
        throw new NotFoundError("export_expired", "This export was deleted after 7 days", { id });
      }
      if (record.status !== "done") {
        throw new ConflictError("export_not_done", "This export is not ready yet", {
          id,
          status: record.status,
        });
      }
      const stream = await deps.files.open(id);
      if (!stream) throw new NotFoundError("export_expired", "The export file is gone", { id });
      return {
        stream,
        filename: record.filename,
        bytes: record.bytes ?? 0,
        contentType: exportContentTypes[record.format],
      };
    },
  };
}
