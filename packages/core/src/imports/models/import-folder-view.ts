export type ImportFolderView = {
  name: string;
  count: number;
  existingProject?: boolean;
  children: ImportFolderView[];
};
