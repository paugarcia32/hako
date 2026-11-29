import type { Db } from "../models/db.js";
import type { DbExecutor } from "../models/db-executor.js";
import type { LibraryScope } from "../models/library-scope.js";
import type { LibraryStores } from "../models/library-stores.js";
import type { Repositories } from "../models/repositories.js";
import type { Store } from "../models/store.js";
import { createActivityLogRepository } from "./activity-log-repository.js";
import { createApiKeysRepository } from "./api-keys-repository.js";
import { createAssetsRepository } from "./assets-repository.js";
import { createChunksRepository } from "./chunks-repository.js";
import { createExportsRepository } from "./exports-repository.js";
import { createFeedEntriesRepository } from "./feed-entries-repository.js";
import { createFeedsRepository } from "./feeds-repository.js";
import { createFileTextRepository } from "./file-text-repository.js";
import { createImportsRepository } from "./imports-repository.js";
import { createItemContentRepository } from "./item-content-repository.js";
import { createItemTranscriptRepository } from "./item-transcript-repository.js";
import { createItemsRepository } from "./items-repository.js";
import { createJobsRepository } from "./jobs-repository.js";
import { createNotesRepository } from "./notes-repository.js";
import { createOperationsRepository } from "./operations-repository.js";
import { createProjectsRepository } from "./projects-repository.js";
import { createSearchRepository } from "./search-repository.js";
import { createSettingsRepository } from "./settings-repository.js";
import { createSmartViewsRepository } from "./smart-views-repository.js";
import { createTagsRepository } from "./tags-repository.js";
import { createTrashRepository } from "./trash-repository.js";

function createRepositories(db: DbExecutor, scope: LibraryScope): Repositories {
  return {
    items: createItemsRepository(db, scope),
    itemContent: createItemContentRepository(db, scope),
    itemTranscripts: createItemTranscriptRepository(db, scope),
    chunks: createChunksRepository(db),
    fileText: createFileTextRepository(db, scope),
    assets: createAssetsRepository(db, scope),
    notes: createNotesRepository(db, scope),
    search: createSearchRepository(db, scope),
    projects: createProjectsRepository(db, scope),
    tags: createTagsRepository(db, scope),
    smartViews: createSmartViewsRepository(db, scope),
    apiKeys: createApiKeysRepository(db, scope),
    activity: createActivityLogRepository(db, scope),
    jobs: createJobsRepository(db, scope),
    operations: createOperationsRepository(db, scope),
    trash: createTrashRepository(db, scope),
    settings: createSettingsRepository(db, scope),
    feeds: createFeedsRepository(db, scope),
    feedEntries: createFeedEntriesRepository(db, scope),
    imports: createImportsRepository(db, scope),
    exports: createExportsRepository(db, scope),
  };
}

export function createStore(db: Db, scope: LibraryScope): Store {
  return {
    ...createRepositories(db, scope),
    transaction(work) {
      // Immediate, so a read-then-write never fails with SQLITE_BUSY against the admin CLI.
      return db.transaction((tx) => work(createRepositories(tx, scope)), { behavior: "immediate" });
    },
  };
}

export function createLibraryStores(db: Db): LibraryStores {
  const byUser = new Map<string, Store>();
  return {
    forUser(userId) {
      let store = byUser.get(userId);
      if (!store) {
        store = createStore(db, { kind: "user", userId });
        byUser.set(userId, store);
      }
      return store;
    },
    all: createStore(db, { kind: "all" }),
  };
}
