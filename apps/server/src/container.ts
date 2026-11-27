import { randomUUIDv7 } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  cleanupExportsJob,
  cleanupExportsJobType,
  createCleanupExportsHandler,
  createExportFileStore,
  createExportService,
  createRunExportHandler,
  runExportJobType,
} from "@hako/core/exports";
import {
  createFeedEntryService,
  createFeedService,
  createPurgeFeedEntriesHandler,
  createRefreshFeedHandler,
  createScheduleFeedRefreshHandler,
  purgeFeedEntriesJob,
  purgeFeedEntriesJobType,
  refreshFeedJobType,
  scheduleFeedRefreshJob,
  scheduleFeedRefreshJobType,
} from "@hako/core/feeds";
import {
  createFileService,
  createOcrFileHandler,
  createProcessFileHandler,
  ocrFileJobType,
  processFileJobType,
} from "@hako/core/files";
import { createHistoryService } from "@hako/core/history";
import {
  createAssetStore,
  createImageService,
  createStoreItemImageHandler,
  createSweepAssetsHandler,
  enqueueImageBackfill,
  storeItemImageJobType,
  sweepAssetsJob,
  sweepAssetsJobType,
} from "@hako/core/images";
import {
  cleanupImportsJob,
  cleanupImportsJobType,
  createCleanupImportsHandler,
  createImportFileStore,
  createImportService,
  createReadImportHandler,
  createRunImportHandler,
  readImportJobType,
  runImportJobType,
} from "@hako/core/imports";
import {
  createFetchItemHandler,
  enqueuePendingFetches,
  fetchItemJobType,
} from "@hako/core/ingestion";
import { createItemService } from "@hako/core/items";
import { createJobService } from "@hako/core/jobs";
import { createNoteService } from "@hako/core/notes";
import { createProjectService } from "@hako/core/projects";
import { createIndexItemHandler, enqueueStaleIndexes, indexItemJobType } from "@hako/core/search";
import { createSettingsService } from "@hako/core/settings";
import { createSetupService } from "@hako/core/setup";
import { createSmartViewService } from "@hako/core/smart-views";
import { createTagService } from "@hako/core/tags";
import {
  createPurgeTrashHandler,
  createTrashService,
  purgeTrashJob,
  purgeTrashJobType,
} from "@hako/core/trash";
import { createUndoService } from "@hako/core/undo";
import {
  closeDb,
  createStore,
  createUsersRepository,
  openDb,
  optimizeDb,
  runMigrations,
} from "@hako/db";
import {
  createFeedFetcher,
  createGuardedFetch,
  createImageFetcher,
  createItemFetcher,
  createJsonFetcher,
  createOcrEngine,
  createPageFetcher,
  extractArticle,
} from "@hako/extractors";
import { createJobRunner } from "@hako/jobs";
import { createApiKeyManager } from "./auth/api-key-manager.js";
import { resolveAuthSecret } from "./auth/auth-secret.js";
import { createAuth } from "./auth/create-auth.js";
import { createSessionManager } from "./auth/session-manager.js";
import type { Container, ContainerDeps } from "./models/container.js";
import { PackageJson } from "./models/package-json.js";

// The server never closes its connection, so the planner's statistics are refreshed on a timer.
const optimizeIntervalMs = 6 * 60 * 60 * 1000;

const { version } = PackageJson.parse(
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")),
);

export function createContainer(deps: ContainerDeps): Container {
  const { config, log } = deps;
  const db = deps.db ?? openDb(config.dbPath);
  runMigrations(db);
  log.debug({ dbPath: config.dbPath }, "database ready");

  const setup = createSetupService({ users: createUsersRepository(db) });
  const store = createStore(db);
  const now = () => new Date();
  // Time-ordered, so new rows go to the end of each id index instead of anywhere in it.
  const newId = () => randomUUIDv7();
  const smartViews = createSmartViewService({ store, now, newId });
  const auth = createAuth({
    config,
    db,
    log,
    secret: resolveAuthSecret(config),
    setup,
    smartViews,
  });

  let optimizeTimer: NodeJS.Timeout | undefined;
  const jobs = createJobRunner({
    store,
    log: log.child({ component: "jobs" }),
    now,
    newId,
    concurrency: config.jobConcurrency,
  });
  const runtime = { store, now, newId, enqueue: jobs.enqueue };
  const assets = createAssetStore(config.dataDir);
  const fileRuntime = { ...runtime, assets, maxFileBytes: config.maxFileBytes };
  jobs.register(
    fetchItemJobType,
    createFetchItemHandler({
      store,
      now,
      enqueue: jobs.enqueue,
      fetchItem: createItemFetcher({
        fetchPage:
          deps.fetchPage ??
          createPageFetcher({
            allowPrivate: config.fetchAllowPrivate,
            maxFileBytes: config.maxFileBytes,
          }),
        fetchJson: deps.fetchJson ?? createJsonFetcher({ allowPrivate: config.fetchAllowPrivate }),
        fetchApi: deps.fetchApi ?? createGuardedFetch({ allowPrivate: config.fetchAllowPrivate }),
        extractArticle,
        logger: log.child({ component: "extractors" }),
      }),
      files: fileRuntime,
    }),
  );

  jobs.register(indexItemJobType, createIndexItemHandler({ store }));

  const imageRuntime = {
    ...runtime,
    assets,
    fetchImage: deps.fetchImage ?? createImageFetcher({ allowPrivate: config.fetchAllowPrivate }),
    maxUploadBytes: config.maxFileBytes,
  };
  jobs.register(storeItemImageJobType, createStoreItemImageHandler(imageRuntime));
  jobs.register(sweepAssetsJobType, createSweepAssetsHandler(imageRuntime));

  const ocr = createOcrEngine({ langs: config.ocrLangs });
  jobs.register(processFileJobType, createProcessFileHandler(fileRuntime));
  jobs.register(
    ocrFileJobType,
    createOcrFileHandler({ ...fileRuntime, ocr, maxOcrPages: config.ocrMaxPages }),
  );
  const trash = createTrashService(runtime);
  jobs.register(purgeTrashJobType, createPurgeTrashHandler({ trash, now }));

  const feedRuntime = {
    ...runtime,
    fetchFeed: deps.fetchFeed ?? createFeedFetcher({ allowPrivate: config.fetchAllowPrivate }),
  };
  jobs.register(refreshFeedJobType, createRefreshFeedHandler(feedRuntime));
  jobs.register(scheduleFeedRefreshJobType, createScheduleFeedRefreshHandler(runtime));
  jobs.register(purgeFeedEntriesJobType, createPurgeFeedEntriesHandler(runtime));

  const importRuntime = {
    ...runtime,
    files: createImportFileStore(config.dataDir),
    maxFileBytes: config.maxFileBytes,
  };
  jobs.register(readImportJobType, createReadImportHandler(importRuntime));
  jobs.register(runImportJobType, createRunImportHandler(importRuntime));
  jobs.register(cleanupImportsJobType, createCleanupImportsHandler(importRuntime));

  const items = createItemService(runtime);
  const exportRuntime = { ...runtime, items, assets, files: createExportFileStore(config.dataDir) };
  jobs.register(runExportJobType, createRunExportHandler(exportRuntime));
  jobs.register(cleanupExportsJobType, createCleanupExportsHandler(exportRuntime));

  return {
    config,
    log,
    db,
    auth,
    apiKeys: createApiKeyManager(auth),
    sessions: createSessionManager(auth),
    jobs,
    services: {
      setup,
      items,
      notes: createNoteService(runtime),
      images: createImageService(imageRuntime),
      files: createFileService(fileRuntime),
      projects: createProjectService(runtime),
      tags: createTagService(runtime),
      smartViews,
      trash,
      undo: createUndoService(runtime),
      history: createHistoryService(runtime),
      settings: createSettingsService(runtime),
      feeds: createFeedService(feedRuntime),
      feedEntries: createFeedEntryService(runtime),
      jobs: createJobService({ ...runtime, catalog: jobs }),
      imports: createImportService({ ...importRuntime, trash }),
      exports: createExportService(exportRuntime),
    },
    version,
    start() {
      jobs.recover();
      const enqueued = enqueuePendingFetches({ store, enqueue: jobs.enqueue });
      if (enqueued > 0) log.info({ enqueued }, "pending fetches enqueued");
      const reindexed = enqueueStaleIndexes({ store, enqueue: jobs.enqueue });
      if (reindexed > 0) log.info({ enqueued: reindexed }, "stale search indexes enqueued");
      // The dedupe key keeps a single purge job queued; each run queues the next one a day later.
      jobs.enqueue(purgeTrashJob());
      jobs.enqueue(scheduleFeedRefreshJob());
      jobs.enqueue(purgeFeedEntriesJob());
      jobs.enqueue(sweepAssetsJob());
      jobs.enqueue(cleanupImportsJob());
      jobs.enqueue(cleanupExportsJob());
      const images = enqueueImageBackfill(runtime);
      if (images > 0) log.info({ enqueued: images }, "images of older items enqueued");
      jobs.start();
      optimizeTimer = setInterval(() => optimizeDb(db), optimizeIntervalMs);
      optimizeTimer.unref();
    },
    async close() {
      clearInterval(optimizeTimer);
      await jobs.stop();
      await ocr.close();
      if (db.$client.open) closeDb(db);
    },
  };
}
