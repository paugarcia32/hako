import type { ProjectRef as ProjectRefRecord } from "@hako/db";
import { ProjectColor, ProjectIcon, type ProjectRef } from "@hako/schemas";

// Stored as text; anything outside the palette or icon list shows as the neutral dot.
export function toProjectAppearance(project: { color: string; icon: string }) {
  return {
    color: ProjectColor.catch("neutral").parse(project.color),
    icon: ProjectIcon.catch("dot").parse(project.icon),
  };
}

export function toProjectRef(project: ProjectRefRecord): ProjectRef {
  return { id: project.id, name: project.name, ...toProjectAppearance(project) };
}
