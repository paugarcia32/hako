import type { ActivityData } from "@hako/db";
import { fieldChange } from "../activity/field-change.js";
import type { InverseContext } from "./models/inverse-context.js";
import { NamedChangesData } from "./models/named-changes-data.js";
import { parseData, undoConflict } from "./undo-conflict.js";

type Named = { name: string; description?: string };

// Reverts `{ name, description }` changes after checking both still hold their `to` value.
export function revertNamed<T extends Named>(
  ctx: InverseContext,
  current: T | undefined,
  nameTaken: (name: string) => boolean,
): { next: T; data: ActivityData } {
  const { row } = ctx;
  const changes = parseData(row, NamedChangesData);
  if (!current) throw undoConflict(row, `the ${row.targetType} was deleted since`);
  const changed = undoConflict(row, `${current.name} changed since`, current.name);
  const next: T = { ...current };
  const data: ActivityData = {};
  if (changes.name) {
    if (current.name !== changes.name.to) throw changed;
    const from = changes.name.from ?? current.name;
    if (nameTaken(from))
      throw undoConflict(row, `the name ${from} is used by another ${row.targetType}`);
    next.name = from;
    data.name = fieldChange(current.name, from);
  }
  if (changes.description) {
    if (current.description !== changes.description.to) throw changed;
    next.description = changes.description.from;
    data.description = fieldChange(current.description, changes.description.from);
  }
  return { next, data };
}
