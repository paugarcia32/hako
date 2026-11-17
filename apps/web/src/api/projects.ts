import {
  type CreateProjectInput,
  ProjectListResponse,
  ProjectSummary,
  type UpdateProjectInput,
} from "@hako/schemas";
import { deleteResource, getJson, patchJson, postJson } from "./request.js";

const projectPath = (id: string) => `/api/projects/${encodeURIComponent(id)}`;

export async function listProjects(signal?: AbortSignal) {
  return (await getJson("/api/projects", ProjectListResponse, signal)).projects;
}

export function createProject(input: CreateProjectInput) {
  return postJson("/api/projects", input, ProjectSummary);
}

export function updateProject(id: string, input: UpdateProjectInput) {
  return patchJson(projectPath(id), input, ProjectSummary);
}

export function deleteProject(id: string) {
  return deleteResource(projectPath(id));
}
