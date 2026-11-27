import { z } from "zod";
import { FieldChange } from "./field-change.js";
import { TargetRef } from "./target-ref.js";

export const noteActions = ["added", "set", "deleted"] as const;

export const OperationChange = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("fields"), target: TargetRef, fields: z.array(FieldChange) }),
  z.object({
    kind: z.literal("tags"),
    target: TargetRef,
    added: z.array(z.string()),
    removed: z.array(z.string()),
    created: z.array(z.string()),
  }),
  z.object({
    kind: z.literal("moved"),
    target: TargetRef,
    from: TargetRef.optional(),
    to: TargetRef.optional(),
  }),
  z.object({ kind: z.literal("created"), target: TargetRef }),
  z.object({ kind: z.literal("deleted"), target: TargetRef }),
  z.object({ kind: z.literal("restored"), target: TargetRef }),
  z.object({
    kind: z.literal("note"),
    target: TargetRef,
    action: z.enum(noteActions),
    // Absent when the note is gone and its text was not kept.
    text: z.string().optional(),
    previous: z.string().optional(),
  }),
  z.object({
    kind: z.literal("image"),
    target: TargetRef,
    // Asset ids, only while the image is still stored.
    from: z.string().optional(),
    to: z.string().optional(),
  }),
  z.object({
    kind: z.literal("merged"),
    target: TargetRef,
    sources: z.array(z.string()),
    itemCount: z.number().int().nonnegative(),
  }),
  z.object({
    kind: z.literal("reordered"),
    targetKind: z.enum(["project", "smart_view"]),
    count: z.number().int().nonnegative(),
  }),
  z.object({
    kind: z.literal("entries"),
    target: TargetRef,
    action: z.enum(["read", "dismissed", "undismissed", "saved"]),
    count: z.number().int().nonnegative(),
  }),
  z.object({ kind: z.literal("summary"), target: TargetRef, text: z.string() }),
]);
export type OperationChange = z.infer<typeof OperationChange>;
