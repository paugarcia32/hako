import type { ImportFolder } from "@hako/schemas";
import { Checkbox, Input, SegmentedControl, Select } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { effectiveFolders, noImportProject } from "../../lib/import-options.js";
import type { ImportFormValues } from "../../models/import-form-values.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { ImportFolderTree } from "./import-folder-tree.js";

type Props = {
  values: ImportFormValues;
  folders: ImportFolder[];
  onChange(values: ImportFormValues): void;
};

const duplicateOptions = [
  { value: "skip", label: "Skip" },
  { value: "merge", label: "Merge" },
];

const folderOptions = [
  { value: "projects", label: "Top-level folders as projects, subfolders as tags" },
  { value: "tags", label: "All folders as tags" },
  { value: "ignore", label: "Ignore folders" },
];

const targetedFolderOptions = [
  { value: "tags", label: "Folders become tags" },
  { value: "ignore", label: "Ignore folders" },
];

const statusOptions = [
  { value: "inbox", label: "Inbox" },
  { value: "read", label: "Read" },
  { value: "archived", label: "Archived" },
];

export function ImportOptionsForm({ values, folders, onChange }: Props) {
  const projects = useQuery(projectsQuery);
  const targeted = values.projectId !== noImportProject;
  const set = (patch: Partial<ImportFormValues>) => onChange({ ...values, ...patch });
  const projectOptions = [
    { value: noImportProject, label: "No project (use the folders)" },
    ...(projects.data?.map((project) => ({ value: project.id, label: project.name })) ?? []),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <span className="text-secondary text-sm-medium">Items already in Hako</span>
        <SegmentedControl
          label="Items already in Hako"
          size="sm"
          options={duplicateOptions}
          value={values.duplicates}
          onValueChange={(value) => {
            if (value === "skip" || value === "merge") set({ duplicates: value });
          }}
        />
        <p className="text-tertiary text-xs">
          {values.duplicates === "merge"
            ? "Add the file's tags, and its project and note when the item has none."
            : "Leave them as they are."}
        </p>
      </div>

      <Select
        label="Folders"
        value={effectiveFolders(values)}
        options={targeted ? targetedFolderOptions : folderOptions}
        onValueChange={(value) => {
          if (value === "projects" || value === "tags" || value === "ignore") {
            set({ folders: value });
          }
        }}
      />
      {effectiveFolders(values) !== "ignore" && <ImportFolderTree folders={folders} />}

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Project"
          value={values.projectId}
          options={projectOptions}
          onValueChange={(projectId) => set({ projectId })}
        />
        <Input
          label="Extra tag"
          placeholder="from-raindrop"
          maxLength={100}
          value={values.extraTag}
          onChange={(event) => set({ extraTag: event.target.value })}
        />
      </div>

      <Select
        label="Status"
        hint="For items the file doesn't mark as read or archived."
        value={values.defaultStatus}
        options={statusOptions}
        onValueChange={(value) => {
          if (value === "inbox" || value === "read" || value === "archived") {
            set({ defaultStatus: value });
          }
        }}
      />

      <div className="flex flex-col gap-1">
        <Checkbox
          checked={values.fetch}
          onCheckedChange={(fetch) => set({ fetch })}
          label="Fetch page content"
        />
        <p className="pl-6 text-tertiary text-xs">
          Off: items keep the title from the file; fetch later from each item.
        </p>
      </div>
    </div>
  );
}
