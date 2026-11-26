export type ImportFolderTarget = {
  kind: "project" | "tag";
  name: string;
  existingProject: boolean;
};

export type ImportFolderMapping = {
  from: string;
  targets: ImportFolderTarget[];
};
