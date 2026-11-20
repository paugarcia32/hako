import type { ProjectRecord } from "./project-record.js";
import type { ProjectStats } from "./project-stats.js";
import type { ProjectWithCount } from "./project-with-count.js";

// Live projects only; trashed ones are read through the trash repository.
export type ProjectsRepository = {
  findById(id: string): ProjectRecord | undefined;
  findByName(name: string): ProjectRecord | undefined;
  // In sidebar order.
  list(): ProjectRecord[];
  listWithCounts(): ProjectWithCount[];
  countItems(id: string): number;
  stats(id: string): ProjectStats;
  nextPosition(): number;
  setPositions(ids: string[], updatedAt: Date): void;
  insert(project: ProjectRecord): void;
  save(project: ProjectRecord): void;
  delete(id: string): void;
};
