// Key of the group of items without a project; the other project groups use the project id.
export const noProjectGroupKey = "none";

export type ItemGroupCount = {
  key: string;
  projectName?: string;
  count: number;
};
