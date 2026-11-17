import type { ProjectRecord } from "./project-record.js";
import type { ProjectWithCount } from "./project-with-count.js";

export type ProjectsRepository = {
  findById(id: string): ProjectRecord | undefined;
  findByName(name: string): ProjectRecord | undefined;
  listWithCounts(): ProjectWithCount[];
  countItems(id: string): number;
  insert(project: ProjectRecord): void;
  save(project: ProjectRecord): void;
  delete(id: string): void;
};
