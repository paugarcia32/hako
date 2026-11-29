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
import type { SmartViewService } from "@hako/core/smart-views";
import type { TagService } from "@hako/core/tags";
import type { TrashService } from "@hako/core/trash";
import type { UndoService } from "@hako/core/undo";

// One user's library: every service here reads and writes only that user's rows.
export type LibraryServices = {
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
