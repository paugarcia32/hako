import { type EditableField, editableFields } from "../models/editable-field.js";
import type { TitleSource } from "../models/title-source.js";

// A hand-written title is `title_source = 'user'`; listing it in `edited_fields` too would store the fact twice.
export function storedEditedFields(fields: EditableField[]): EditableField[] {
  return fields.filter((field) => field !== "title");
}

export function editedFieldsOf(stored: EditableField[], titleSource: TitleSource): EditableField[] {
  const edited = new Set(storedEditedFields(stored));
  if (titleSource === "user") edited.add("title");
  return editableFields.filter((field) => edited.has(field));
}
