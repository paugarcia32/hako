import type { ProjectDetails } from "@hako/core/projects";
import type { ProjectWithCount } from "@hako/db";
import type { ProjectDetail, ProjectSummary } from "@hako/schemas";
import { toProjectAppearance } from "./project-ref.js";

export function toProjectSummary(project: ProjectWithCount): ProjectSummary {
  const summary: ProjectSummary = {
    id: project.id,
    name: project.name,
    ...toProjectAppearance(project),
    position: project.position,
    itemCount: project.itemCount,
    counts: project.counts,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
  };
  if (project.description) summary.description = project.description;
  if (project.lastItemAt) summary.lastItemAt = project.lastItemAt.toISOString();
  return summary;
}

export function toProjectDetail(project: ProjectDetails): ProjectDetail {
  return toProjectSummary(project);
}
