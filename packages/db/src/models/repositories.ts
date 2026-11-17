import type { ActivityLogRepository } from "./activity-log-repository.js";
import type { ItemsRepository } from "./items-repository.js";
import type { ProjectsRepository } from "./projects-repository.js";
import type { TagsRepository } from "./tags-repository.js";

export type Repositories = {
  items: ItemsRepository;
  projects: ProjectsRepository;
  tags: TagsRepository;
  activity: ActivityLogRepository;
};
