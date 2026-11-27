import type { ImportRecord, Repositories } from "@hako/db";
import { assertMaxBytes, sniffImportFormat } from "@hako/extractors";
import { actorRef } from "../activity/actor-ref.js";
import { recordActivity } from "../activity/record-activity.js";
import { assertCanDelete } from "../auth/assert-can-delete.js";
import { assertLevel } from "../auth/assert-level.js";
import { ConflictError, notFound } from "../errors.js";
import { quote } from "../operations/quote.js";
import { withOperation } from "../operations/with-operation.js";
import { readImportJob, readImportJobType, runImportJob, runImportJobType } from "./import-jobs.js";
import { importSampleSize } from "./import-limits.js";
import type { ImportDetailView } from "./models/import-detail-view.js";
import type { ImportFolderView } from "./models/import-folder-view.js";
import type { ImportServiceDeps } from "./models/import-runtime.js";
import type { ImportService } from "./models/import-service.js";
import type { ImportView } from "./models/import-view.js";

const recentImports = 20;
const defaultEntryPage = 50;

export function createImportService(deps: ImportServiceDeps): ImportService {
  const { store } = deps;

  function requireImport(repos: Repositories, id: string): ImportRecord {
    const found = repos.imports.findById(id);
    if (!found) throw notFound("import", id);
    return found;
  }

  function activeJob(repos: Repositories, record: ImportRecord) {
    const type = record.status === "reading" ? readImportJobType : runImportJobType;
    const job = repos.jobs.latestForTarget(type, "import", record.id);
    return job && (job.status === "running" || job.status === "queued") ? job : undefined;
  }

  function viewOf(repos: Repositories, record: ImportRecord): ImportView {
    const view: ImportView = { record };
    if (record.status === "reading" || record.status === "running") {
      const progress = activeJob(repos, record)?.progress;
      if (progress) view.progress = progress;
    }
    const read = repos.jobs.latestForTarget(readImportJobType, "import", record.id);
    if (read?.startedAt) view.readStartedAt = read.startedAt;
    if (read?.finishedAt) view.readFinishedAt = read.finishedAt;
    if (record.startedAt) {
      view.results = repos.imports.countOutcomes(record.id);
      const fetch = repos.jobs.countBatch(record.id);
      if (fetch.total > 0) view.fetch = fetch;
    }
    return view;
  }

  function foldersOf(repos: Repositories, record: ImportRecord): ImportFolderView[] {
    return (record.preview?.folders ?? []).map((folder) => {
      const view: ImportFolderView = { ...folder };
      if (repos.projects.findByName(folder.name)) view.existingProject = true;
      return view;
    });
  }

  return {
    async upload(actor, { bytes, filename }) {
      assertLevel(actor, "add");
      assertMaxBytes(bytes.byteLength, deps.maxFileBytes);
      const sniffed = sniffImportFormat(bytes, filename);
      const id = deps.newId();
      await deps.files.write(id, bytes);
      try {
        store.transaction((repos) => {
          repos.imports.insert({
            id,
            format: sniffed.format,
            ...(sniffed.format === "csv" && { csvProfile: sniffed.profile }),
            filename: filename.trim() || "bookmarks",
            bytes: bytes.byteLength,
            createdBy: actorRef(actor),
            createdAt: deps.now(),
          });
          deps.enqueue(readImportJob(id), repos.jobs);
        });
      } catch (err) {
        await deps.files.remove(id);
        throw err;
      }
      return viewOf(store, requireImport(store, id));
    },

    list() {
      return store.imports.listRecent(recentImports).map((record) => viewOf(store, record));
    },

    get(id) {
      const record = requireImport(store, id);
      const detail: ImportDetailView = {
        ...viewOf(store, record),
        folders: foldersOf(store, record),
        sample: store.imports.listEntries({ importId: id, limit: importSampleSize }),
      };
      return detail;
    },

    entries(id, filter) {
      requireImport(store, id);
      const limit = filter.limit ?? defaultEntryPage;
      const after = filter.cursor === undefined ? undefined : Number(filter.cursor);
      const rows = store.imports.listEntries({
        importId: id,
        limit: limit + 1,
        ...(filter.outcome && { outcome: filter.outcome }),
        ...(after !== undefined && Number.isInteger(after) && { afterPosition: after }),
      });
      const entries = rows.slice(0, limit);
      const last = entries.at(-1);
      return rows.length > limit && last
        ? { entries, nextCursor: String(last.position) }
        : { entries };
    },

    start(actor, id, options) {
      assertLevel(actor, "add");
      if (options.projectId) assertLevel(actor, "reorganize");
      return withOperation(deps, actor, "Importing bookmarks", (op) => {
        const { repos } = op;
        const record = requireImport(repos, id);
        if (options.projectId && !repos.projects.findById(options.projectId)) {
          throw notFound("project", options.projectId);
        }
        const now = deps.now();
        const started = repos.imports.transition(
          id,
          ["ready"],
          { status: "running", options, operationId: op.id, startedAt: now },
          now,
        );
        if (!started) {
          throw new ConflictError("import_not_ready", "Only an import that was read can start", {
            id,
            status: record.status,
          });
        }
        op.setLabel(`Importing ${quote(record.filename)}`);
        recordActivity(op, {
          action: "import.started",
          targetKind: "import",
          targetId: id,
          data: { filename: record.filename, ...options },
        });
        deps.enqueue(runImportJob(id), repos.jobs);
        return viewOf(repos, requireImport(repos, id));
      });
    },

    async cancel(actor, id) {
      assertLevel(actor, "add");
      const record = store.transaction((repos) => {
        const current = requireImport(repos, id);
        const now = deps.now();
        const job = activeJob(repos, current);
        const cancelled = repos.imports.transition(
          id,
          ["reading", "ready", "running"],
          { status: "cancelled", finishedAt: now },
          now,
        );
        if (!cancelled) {
          throw new ConflictError("import_finished", "This import has already finished", {
            id,
            status: current.status,
          });
        }
        if (job?.status === "queued") repos.jobs.cancel(job.id, now);
        else if (job?.status === "running") repos.jobs.requestCancel(job.id, now);
        return requireImport(repos, id);
      });
      await deps.files.remove(id);
      return viewOf(store, record);
    },

    trashItems(actor, id) {
      assertCanDelete(actor);
      requireImport(store, id);
      const ids = store.imports.listLiveCreatedItemIds(id);
      if (ids.length === 0) return { trashed: 0 };
      return { trashed: deps.trash.trash(actor, ids).trashed.length };
    },
  };
}
