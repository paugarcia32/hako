// Fields the user can write by hand; a fetch never overwrites one of them. A hand-written title is
// `title_source = 'user'`, the rest are listed in `edited_fields`.
export const editableFields = ["title", "description", "content", "image"] as const;
export type EditableField = (typeof editableFields)[number];
