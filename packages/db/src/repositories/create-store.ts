import type { Db } from "../models/db.js";
import type { DbExecutor } from "../models/db-executor.js";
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

function createRepositories(db: DbExecutor): Repositories {
  return {
    items: createItemsRepository(db),
    itemContent: createItemContentRepository(db),
    itemTranscripts: createItemTranscriptRepository(db),
    chunks: createChunksRepository(db),
    fileText: createFileTextRepository(db),
    assets: createAssetsRepository(db),
    notes: createNotesRepository(db),
    search: createSearchRepository(db),
    projects: createProjectsRepository(db),
    tags: createTagsRepository(db),
    smartViews: createSmartViewsRepository(db),
    apiKeys: createApiKeysRepository(db),
    activity: createActivityLogRepository(db),
    jobs: createJobsRepository(db),
    operations: createOperationsRepository(db),
    trash: createTrashRepository(db),
    settings: createSettingsRepository(db),
    feeds: createFeedsRepository(db),
    feedEntries: createFeedEntriesRepository(db),
    imports: createImportsRepository(db),
    exports: createExportsRepository(db),
  };
}

export function createStore(db: Db): Store {
  return {
    ...createRepositories(db),
    transaction(work) {
      // Immediate: the write lock is taken at BEGIN, so a transaction that reads and then writes
      // never fails with SQLITE_BUSY against another connection (the admin CLI).
      return db.transaction((tx) => work(createRepositories(tx)), { behavior: "immediate" });
    },
  };
}
