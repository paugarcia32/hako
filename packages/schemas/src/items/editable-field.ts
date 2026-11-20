import { z } from "zod";

// Fields the user wrote by hand; a refetch never overwrites them.
export const editableFields = ["title", "description", "content", "image"] as const;
export const EditableField = z.enum(editableFields);
export type EditableField = z.infer<typeof EditableField>;
