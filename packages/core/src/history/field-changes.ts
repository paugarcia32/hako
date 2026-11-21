import type { ActivityData } from "@hako/db";
import type { FieldChange } from "@hako/schemas";
import { z } from "zod";
import { fieldChangeSchema } from "../undo/field-change-schema.js";

const FieldValue = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]);
const StoredChange = fieldChangeSchema(FieldValue);

function shown(value: z.infer<typeof FieldValue> | undefined): string | undefined {
  if (value === undefined || value === null) return undefined;
  return Array.isArray(value) ? value.join(", ") : String(value);
}

// Every `{ from, to }` entry of an activity row, except the ones other changes show.
export function fieldChanges(data: ActivityData, skip: readonly string[] = []): FieldChange[] {
  return Object.entries(data).flatMap(([field, value]): FieldChange[] => {
    if (skip.includes(field)) return [];
    const parsed = StoredChange.safeParse(value);
    if (!parsed.success) return [];
    const from = shown(parsed.data.from);
    const to = shown(parsed.data.to);
    if (from === undefined && to === undefined) return [];
    return [{ field, ...(from !== undefined && { from }), ...(to !== undefined && { to }) }];
  });
}
