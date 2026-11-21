import type { ExportScope } from "@hako/schemas";
import type { ExportScopeKind } from "../models/export-scope-kind.js";

// Undefined while the choice is incomplete: a project scope with no project picked.
export function buildExportScope(
  kind: ExportScopeKind,
  projectId: string | undefined,
  query: string | undefined,
): ExportScope | undefined {
  if (kind === "project") return projectId ? { kind: "project", projectId } : undefined;
  if (kind === "view") return query ? { kind: "query", query } : undefined;
  return { kind: "library" };
}
