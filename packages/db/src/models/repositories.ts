import type { ActivityLogRepository } from "./activity-log-repository.js";
import type { ApiKeysRepository } from "./api-keys-repository.js";
import type { ChunksRepository } from "./chunks-repository.js";
import type { ItemContentRepository } from "./item-content-repository.js";
import type { ItemsRepository } from "./items-repository.js";
import type { JobsRepository } from "./jobs-repository.js";
import type { OperationsRepository } from "./operations-repository.js";
import type { ProjectsRepository } from "./projects-repository.js";
import type { SearchRepository } from "./search-repository.js";
import type { SettingsRepository } from "./settings-repository.js";
import type { SmartViewsRepository } from "./smart-views-repository.js";
import type { TagsRepository } from "./tags-repository.js";
import type { TrashRepository } from "./trash-repository.js";

export type Repositories = {
  items: ItemsRepository;
  itemContent: ItemContentRepository;
  chunks: ChunksRepository;
  search: SearchRepository;
  projects: ProjectsRepository;
  tags: TagsRepository;
  smartViews: SmartViewsRepository;
  apiKeys: ApiKeysRepository;
  activity: ActivityLogRepository;
  jobs: JobsRepository;
  operations: OperationsRepository;
  trash: TrashRepository;
  settings: SettingsRepository;
};
