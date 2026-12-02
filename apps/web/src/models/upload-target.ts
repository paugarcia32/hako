// Where files dropped on the current page are saved: "Drop to save to {label}".
export type UploadTarget = {
  label: string;
  projectId?: string;
  tags?: string[];
};
