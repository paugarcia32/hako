import type { ImportDetail } from "@hako/schemas";
import { Input, Select, SettingsRow } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { effectiveFolders, noImportProject } from "../../lib/import-options.js";
import {
  duplicatesDescription,
  fetchDescription,
  folderModeDescription,
  statusDescription,
} from "../../lib/import-step-text.js";
import { importItemCount } from "../../lib/import-text.js";
import type { ImportFormValues } from "../../models/import-form-values.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { ImportFolderPreview } from "./import-folder-preview.js";

type Props = {
  detail: ImportDetail;
  values: ImportFormValues;
  onChange(values: ImportFormValues): void;
};

const folderOptions = [
  { value: "projects", label: "Projects" },
  { value: "tags", label: "Tags" },
  { value: "ignore", label: "Ignore folders" },
];

const targetedFolderOptions = [
  { value: "tags", label: "Tags" },
  { value: "ignore", label: "Ignore folders" },
];

const statusOptions = [
  { value: "inbox", label: "Inbox" },
  { value: "read", label: "Read" },
  { value: "archived", label: "Archived" },
];

const duplicateOptions = [
  { value: "skip", label: "Skip" },
  { value: "merge", label: "Merge" },
];

const fetchOptions = [
  { value: "yes", label: "In the background" },
  { value: "no", label: "Don't fetch" },
];

const controlClassName = "w-44";

export function ImportLandingOptions({ detail, values, onChange }: Props) {
  const projects = useQuery(projectsQuery);
  const set = (patch: Partial<ImportFormValues>) => onChange({ ...values, ...patch });
  const targeted = values.projectId !== noImportProject;
  const folders = effectiveFolders(values);
  const counts = detail.counts;
  const itemCount = counts ? importItemCount(counts, values.duplicates) : 0;
  const projectOptions = [
    { value: noImportProject, label: "No project" },
    ...(projects.data?.map((project) => ({ value: project.id, label: project.name })) ?? []),
  ];

  return (
    <div className="flex flex-col border-t">
      {detail.folders.length > 0 && (
        <SettingsRow
          label="Folders become"
          description={
            <div className="text-sm">
              <p>{folderModeDescription(folders, targeted)}</p>
              <ImportFolderPreview folders={detail.folders} mode={folders} />
            </div>
          }
        >
          <Select
            aria-label="Folders become"
            size="sm"
            className={controlClassName}
            value={folders}
            options={targeted ? targetedFolderOptions : folderOptions}
            onValueChange={(value) => {
              if (value === "projects" || value === "tags" || value === "ignore") {
                set({ folders: value });
              }
            }}
          />
        </SettingsRow>
      )}
      <SettingsRow
        label="Add to a project"
        description={
          <p className="text-sm">Put every item in one project instead of using the folders.</p>
        }
      >
        <Select
          aria-label="Add to a project"
          size="sm"
          className={controlClassName}
          value={values.projectId}
          options={projectOptions}
          onValueChange={(projectId) => set({ projectId })}
        />
      </SettingsRow>
      <SettingsRow
        label="Extra tag"
        description={
          <p className="text-sm">Added to every imported item, for example where it came from.</p>
        }
      >
        <Input
          aria-label="Extra tag"
          size="sm"
          className={controlClassName}
          placeholder="from-raindrop"
          maxLength={100}
          value={values.extraTag}
          onChange={(event) => set({ extraTag: event.target.value })}
        />
      </SettingsRow>
      <SettingsRow
        label="Status of imported items"
        description={
          <p className="text-sm">{statusDescription(values.defaultStatus, itemCount)}</p>
        }
      >
        <Select
          aria-label="Status of imported items"
          size="sm"
          className={controlClassName}
          value={values.defaultStatus}
          options={statusOptions}
          onValueChange={(value) => {
            if (value === "inbox" || value === "read" || value === "archived") {
              set({ defaultStatus: value });
            }
          }}
        />
      </SettingsRow>
      {counts && counts.existing > 0 && (
        <SettingsRow
          label="Duplicates"
          description={
            <p className="text-sm">{duplicatesDescription(counts.existing, values.duplicates)}</p>
          }
        >
          <Select
            aria-label="Duplicates"
            size="sm"
            className={controlClassName}
            value={values.duplicates}
            options={duplicateOptions}
            onValueChange={(value) => {
              if (value === "skip" || value === "merge") set({ duplicates: value });
            }}
          />
        </SettingsRow>
      )}
      <SettingsRow
        label="Fetch the content"
        description={<p className="text-sm">{fetchDescription(values.fetch)}</p>}
      >
        <Select
          aria-label="Fetch the content"
          size="sm"
          className={controlClassName}
          value={values.fetch ? "yes" : "no"}
          options={fetchOptions}
          onValueChange={(value) => set({ fetch: value === "yes" })}
        />
      </SettingsRow>
    </div>
  );
}
