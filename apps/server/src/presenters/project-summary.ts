import type { ProjectWithCount } from "@hako/db";
import type { ProjectSummary } from "@hako/schemas";

export function toProjectSummary(project: ProjectWithCount): ProjectSummary {
  const summary: ProjectSummary = {
    id: project.id,
    name: project.name,
    itemCount: project.itemCount,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
  if (project.description) summary.description = project.description;
  return summary;
}
