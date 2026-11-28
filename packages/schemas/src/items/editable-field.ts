import { z } from "zod";

export const editableFields = ["title", "description", "content", "image"] as const;
export const EditableField = z.enum(editableFields);
export type EditableField = z.infer<typeof EditableField>;
