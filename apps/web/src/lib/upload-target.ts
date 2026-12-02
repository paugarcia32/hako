import type { ProjectSummary } from "@hako/schemas";
import type { UploadTarget } from "../models/upload-target.js";

export function uploadTarget(
  params: { projectId?: string; tagName?: string },
  projects: ProjectSummary[] | undefined,
): UploadTarget {
  const project = params.projectId && projects?.find((p) => p.id === params.projectId);
  if (project) return { label: project.name, projectId: project.id };
  if (params.tagName) return { label: params.tagName, tags: [params.tagName] };
  return { label: "Inbox" };
}
