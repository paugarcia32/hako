import type { ImportOptions } from "@hako/schemas";
import type { ImportFormValues } from "../models/import-form-values.js";

export const noImportProject = "none";

export const defaultImportForm: ImportFormValues = {
  duplicates: "skip",
  folders: "projects",
  projectId: noImportProject,
  extraTag: "",
  defaultStatus: "inbox",
  fetch: true,
};

// With a target project the folders can't become projects too.
export function effectiveFolders(values: ImportFormValues): ImportOptions["folders"] {
  const targeted = values.projectId !== noImportProject;
  return targeted && values.folders === "projects" ? "tags" : values.folders;
}

export function toImportOptions(values: ImportFormValues): Partial<ImportOptions> {
  const extraTag = values.extraTag.trim();
  return {
    duplicates: values.duplicates,
    folders: effectiveFolders(values),
    defaultStatus: values.defaultStatus,
    fetch: values.fetch,
    ...(values.projectId !== noImportProject && { projectId: values.projectId }),
    ...(extraTag && { extraTag }),
  };
}
