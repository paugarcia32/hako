import { z } from "zod";
import { EditableField } from "./editable-field.js";

export const ResetItemFieldsInput = z.object({ fields: z.array(EditableField).min(1) });
export type ResetItemFieldsInput = z.infer<typeof ResetItemFieldsInput>;
