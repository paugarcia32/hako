// Fields the user can write by hand; a fetch never overwrites them.
export const editableFields = ["title", "description", "content", "image"] as const;
export type EditableField = (typeof editableFields)[number];
