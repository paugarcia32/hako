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
  createInviteService,
  createPurgeUserHandler,
  createUserAdminService,
  purgeUserJobType,
} from "@hako/core/users";
import {
  closeDb,
  createInvitesRepository,
  createLibraryStores,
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
import type { LibraryServices } from "./models/library-services.js";
import { PackageJson } from "./models/package-json.js";

const optimizeIntervalMs = 6 * 60 * 60 * 1000;

const { version } = PackageJson.parse(
  JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")),
);

export function createContainer(deps: ContainerDeps): Container {
  const { config, log } = deps;
  const db = deps.db ?? openDb(config.dbPath, { cacheMb: config.dbCacheMb });
  runMigrations(db);
  log.debug({ dbPath: config.dbPath }, "database ready");

  const users = createUsersRepository(db);
  const setup = createSetupService({ users });
  const stores = createLibraryStores(db);
  const now = () => new Date();
  // Time-ordered, so new rows go to the end of each id index instead of anywhere in it.
  const newId = () => randomUUIDv7();

  let optimizeTimer: NodeJS.Timeout | undefined;
  const jobs = createJobRunner({
    stores,
    log: log.child({ component: "jobs" }),
    now,
    newId,
    concurrency: config.jobConcurrency,
  });
  const assets = createAssetStore(config.dataDir);
  const importFiles = createImportFileStore(config.dataDir);
  const exportFiles = createExportFileStore(config.dataDir);
  const ocr = createOcrEngine({ langs: config.ocrLangs });
  const fetchItem = createItemFetcher({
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
  });
  const fetchImage =
    deps.fetchImage ?? createImageFetcher({ allowPrivate: config.fetchAllowPrivate });
  const fetchFeed = deps.fetchFeed ?? createFeedFetcher({ allowPrivate: config.fetchAllowPrivate });

  // The instance's own housekeeping, across every library.
  const instance = { store: stores.all, now, newId, enqueue: jobs.enqueue };

  function runtimeFor(userId: string) {
    return { store: stores.forUser(userId), now, newId, enqueue: jobs.enqueueFor(userId) };
  }

  function libraryFor(userId: string) {
    const runtime = runtimeFor(userId);
    const items = createItemService(runtime);
    return {
      runtime,
      items,
      trash: createTrashService(runtime),
      fileRuntime: { ...runtime, assets, maxFileBytes: config.maxFileBytes },
      imageRuntime: { ...runtime, assets, fetchImage, maxUploadBytes: config.maxFileBytes },
      feedRuntime: { ...runtime, fetchFeed },
      importRuntime: { ...runtime, files: importFiles, maxFileBytes: config.maxFileBytes },
      exportRuntime: { ...runtime, items, assets, files: exportFiles },
    };
  }

  const servicesByUser = new Map<string, LibraryServices>();
  function servicesFor(userId: string): LibraryServices {
    const cached = servicesByUser.get(userId);
    if (cached) return cached;
    const library = libraryFor(userId);
    const { runtime, items, trash } = library;
    const services: LibraryServices = {
      items,
      notes: createNoteService(runtime),
      images: createImageService(library.imageRuntime),
      files: createFileService(library.fileRuntime),
      projects: createProjectService(runtime),
      tags: createTagService(runtime),
      smartViews: createSmartViewService(runtime),
      trash,
      undo: createUndoService(runtime),
      history: createHistoryService(runtime),
      settings: createSettingsService(runtime),
      feeds: createFeedService(library.feedRuntime),
      feedEntries: createFeedEntryService(runtime),
      jobs: createJobService({ ...runtime, catalog: jobs }),
      imports: createImportService({ ...library.importRuntime, trash }),
      exports: createExportService(library.exportRuntime),
    };
    servicesByUser.set(userId, services);
    return services;
  }

  const userJob = { visibility: "user" } as const;
  const internalJob = { visibility: "internal" } as const;
  const cancellableJob = { visibility: "user", cancellable: true } as const;
  jobs.registerForUser(
    fetchItemJobType,
    (userId) => {
      const { runtime, fileRuntime } = libraryFor(userId);
      return createFetchItemHandler({ ...runtime, fetchItem, files: fileRuntime });
    },
    userJob,
  );
  jobs.registerForUser(
    indexItemJobType,
    (userId) => createIndexItemHandler(runtimeFor(userId)),
    internalJob,
  );
  jobs.registerForUser(
    storeItemImageJobType,
    (userId) => createStoreItemImageHandler(libraryFor(userId).imageRuntime),
    internalJob,
  );
  jobs.registerForUser(
    processFileJobType,
    (userId) => createProcessFileHandler(libraryFor(userId).fileRuntime),
    userJob,
  );
  jobs.registerForUser(
    ocrFileJobType,
    (userId) =>
      createOcrFileHandler({
        ...libraryFor(userId).fileRuntime,
        ocr,
        maxOcrPages: config.ocrMaxPages,
      }),
    userJob,
  );
  jobs.registerForUser(
    purgeTrashJobType,
    (userId) => createPurgeTrashHandler({ userId, trash: servicesFor(userId).trash, now }),
    internalJob,
  );
  jobs.registerForUser(
    refreshFeedJobType,
    (userId) => createRefreshFeedHandler(libraryFor(userId).feedRuntime),
    internalJob,
  );
  jobs.registerForUser(
    scheduleFeedRefreshJobType,
    (userId) => createScheduleFeedRefreshHandler({ ...runtimeFor(userId), userId }),
    internalJob,
  );
  jobs.registerForUser(
    readImportJobType,
    (userId) => createReadImportHandler(libraryFor(userId).importRuntime),
    userJob,
  );
  jobs.registerForUser(
    runImportJobType,
    (userId) => createRunImportHandler(libraryFor(userId).importRuntime),
    cancellableJob,
  );
  jobs.registerForUser(
    runExportJobType,
    (userId) => createRunExportHandler(libraryFor(userId).exportRuntime),
    cancellableJob,
  );

  jobs.register(sweepAssetsJobType, createSweepAssetsHandler({ ...instance, assets, fetchImage }));
  jobs.register(purgeFeedEntriesJobType, createPurgeFeedEntriesHandler(instance));
  jobs.register(
    cleanupImportsJobType,
    createCleanupImportsHandler({
      ...instance,
      files: importFiles,
      maxFileBytes: config.maxFileBytes,
    }),
  );
  jobs.register(
    cleanupExportsJobType,
    createCleanupExportsHandler({ ...instance, files: exportFiles }),
  );

  function scheduleLibrary(userId: string) {
    const enqueue = jobs.enqueueFor(userId);
    enqueue(purgeTrashJob(userId));
    enqueue(scheduleFeedRefreshJob(userId));
  }

  function setUpLibrary(userId: string) {
    servicesFor(userId).smartViews.seedDefaults({ kind: "system" });
    scheduleLibrary(userId);
  }

  async function hashPassword(password: string) {
    return (await auth.$context).password.hash(password);
  }

  function resumeLibrary(userId: string) {
    const runtime = runtimeFor(userId);
    const fetches = enqueuePendingFetches(runtime);
    if (fetches > 0) log.info({ userId, enqueued: fetches }, "pending fetches enqueued");
    const reindexed = enqueueStaleIndexes(runtime);
    if (reindexed > 0) log.info({ userId, enqueued: reindexed }, "stale search indexes enqueued");
    const images = enqueueImageBackfill(runtime);
    if (images > 0) log.info({ userId, enqueued: images }, "images of older items enqueued");
    scheduleLibrary(userId);
  }

  jobs.registerForUser(
    purgeUserJobType,
    (userId) => createPurgeUserHandler({ userId, users }),
    internalJob,
  );

  const auth = createAuth({
    config,
    db,
    log,
    secret: resolveAuthSecret(config),
    setup,
    onUserCreated: setUpLibrary,
  });

  return {
    config,
    log,
    db,
    auth,
    apiKeys: createApiKeyManager(auth),
    sessions: createSessionManager(auth),
    jobs,
    setup,
    users: createUserAdminService({
      users,
      hashPassword,
      enqueueFor: jobs.enqueueFor,
      onUserCreated: setUpLibrary,
      now,
      newId,
    }),
    invites: createInviteService({
      invites: createInvitesRepository(db),
      users,
      hashPassword,
      onUserCreated: setUpLibrary,
      now,
      newId,
    }),
    servicesFor,
    version,
    start() {
      jobs.recover();
      for (const userId of users.listIds()) resumeLibrary(userId);
      jobs.enqueue(purgeFeedEntriesJob());
      jobs.enqueue(sweepAssetsJob());
      jobs.enqueue(cleanupImportsJob());
      jobs.enqueue(cleanupExportsJob());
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
