import type { ExportService } from "@hako/core/exports";
import type { FeedEntryService, FeedService } from "@hako/core/feeds";
import type { FileService } from "@hako/core/files";
import type { HistoryService } from "@hako/core/history";
import type { ImageService } from "@hako/core/images";
import type { ImportService } from "@hako/core/imports";
import type { ItemService } from "@hako/core/items";
import type { JobService } from "@hako/core/jobs";
import type { NoteService } from "@hako/core/notes";
import type { ProjectService } from "@hako/core/projects";
import type { SettingsService } from "@hako/core/settings";
import type { SetupService } from "@hako/core/setup";
import type { SmartViewService } from "@hako/core/smart-views";
import type { TagService } from "@hako/core/tags";
import type { TrashService } from "@hako/core/trash";
import type { UndoService } from "@hako/core/undo";
import type { Db } from "@hako/db";
import type { FetchApi, FetchFeed, FetchImage, FetchJson, FetchPage } from "@hako/extractors";
import type { JobRunner } from "@hako/jobs";
import type { Logger } from "pino";
import type { ApiKeyManager } from "./api-key-manager.js";
import type { Auth } from "./auth.js";
import type { Config } from "./config.js";
import type { SessionManager } from "./session-manager.js";

export type Container = {
  config: Config;
  log: Logger;
  db: Db;
  auth: Auth;
  apiKeys: ApiKeyManager;
  sessions: SessionManager;
  jobs: JobRunner;
  services: {
    setup: SetupService;
    items: ItemService;
    notes: NoteService;
    images: ImageService;
    files: FileService;
    projects: ProjectService;
    tags: TagService;
    smartViews: SmartViewService;
    trash: TrashService;
    undo: UndoService;
    history: HistoryService;
    settings: SettingsService;
    feeds: FeedService;
    feedEntries: FeedEntryService;
    jobs: JobService;
    imports: ImportService;
    exports: ExportService;
  };
  version: string;
  // Recovers interrupted jobs and starts the job runner.
  start(): void;
  close(): Promise<void>;
};

export type ContainerDeps = {
  config: Config;
  log: Logger;
  db?: Db;
  fetchPage?: FetchPage;
  fetchJson?: FetchJson;
  fetchApi?: FetchApi;
  fetchFeed?: FetchFeed;
  fetchImage?: FetchImage;
};
