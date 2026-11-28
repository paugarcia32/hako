import type { ExportScope } from "@hako/schemas";
import type { ExportScopeKind } from "../models/export-scope-kind.js";

export function buildExportScope(
  kind: ExportScopeKind,
  projectId: string | undefined,
  query: string | undefined,
): ExportScope | undefined {
  if (kind === "project") return projectId ? { kind: "project", projectId } : undefined;
  if (kind === "view") return query ? { kind: "query", query } : undefined;
  return { kind: "library" };
}
