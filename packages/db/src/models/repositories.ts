import type { ActivityLogRepository } from "./activity-log-repository.js";
import type { ChunksRepository } from "./chunks-repository.js";
import type { ItemContentRepository } from "./item-content-repository.js";
import type { ItemsRepository } from "./items-repository.js";
import type { JobsRepository } from "./jobs-repository.js";
import type { ProjectsRepository } from "./projects-repository.js";
import type { SearchRepository } from "./search-repository.js";
import type { TagsRepository } from "./tags-repository.js";

export type Repositories = {
  items: ItemsRepository;
  itemContent: ItemContentRepository;
  chunks: ChunksRepository;
  search: SearchRepository;
  projects: ProjectsRepository;
  tags: TagsRepository;
  activity: ActivityLogRepository;
  jobs: JobsRepository;
};
