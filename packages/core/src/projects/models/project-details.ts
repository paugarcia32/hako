import type { ItemStatusCounts, ProjectWithCount } from "@hako/db";

export type ProjectDetails = ProjectWithCount & { counts: ItemStatusCounts };
