export const editableFields = ["title", "description", "content", "image"] as const;
export type EditableField = (typeof editableFields)[number];
