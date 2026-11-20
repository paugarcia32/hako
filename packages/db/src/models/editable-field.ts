// Fields the user can write by hand; a fetch never overwrites one listed in `edited_fields`.
export const editableFields = ["title", "description", "content", "image"] as const;
export type EditableField = (typeof editableFields)[number];
