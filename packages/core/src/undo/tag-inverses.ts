import type { ActivityData } from "@hako/db";
import { z } from "zod";
import { fieldChange } from "../activity/field-change.js";
import { recordActivity } from "../activity/record-activity.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import { DeletedTagData } from "../tags/models/deleted-tag-data.js";
import { TagMergedData } from "../tags/models/tag-merged-data.js";
import { restoreTag, tagSnapshot } from "../tags/tag-snapshot.js";
import { fieldChangeSchema } from "./field-change-schema.js";
import { revertNamed } from "./group-inverses.js";
import type { Inverse } from "./models/inverse.js";
import type { InverseContext } from "./models/inverse-context.js";
import { parseData, undoConflict } from "./undo-conflict.js";

const TagAcceptedData = z.object({ status: fieldChangeSchema(z.enum(["confirmed", "suggested"])) });
const DismissedData = z.object({ tagIds: z.tuple([z.string(), z.string()]) });

function assertFree(ctx: InverseContext, id: string, name: string): void {
  const { op, row } = ctx;
  if (op.repos.tags.findById(id) || op.repos.tags.findByNames([name]).length > 0) {
    throw undoConflict(row, `a tag named ${name} exists again`, name);
  }
}

function recreate(op: OperationScope, id: string, data: DeletedTagData): void {
  restoreTag(op.repos, id, data, op.runtime.now());
  recordActivity(op, {
    action: "tag.created",
    targetKind: "tag",
    targetId: id,
    data: { name: data.name, status: data.status },
  });
}

export const undoTagChanged: Inverse = (ctx) => {
  const { op, row } = ctx;
  const { repos } = op;
  const { next, data } = revertNamed(ctx, repos.tags.findById(row.targetId), (name) =>
    repos.tags.findByNames([name]).some((t) => t.id !== row.targetId),
  );
  repos.tags.save({ ...next, updatedAt: op.runtime.now() });
  recordActivity(op, {
    action: data.name ? "tag.renamed" : "tag.updated",
    targetKind: "tag",
    targetId: row.targetId,
    data,
  });
};

export const undoTagDeleted: Inverse = (ctx) => {
  const deleted = parseData(ctx.row, DeletedTagData);
  assertFree(ctx, ctx.row.targetId, deleted.name);
  recreate(ctx.op, ctx.row.targetId, deleted);
};

export const undoTagCreated: Inverse = ({ op, row }) => {
  const { repos } = op;
  const tag = repos.tags.findById(row.targetId);
  if (!tag) throw undoConflict(row, "the tag was deleted since");
  const data: ActivityData = tagSnapshot(repos, tag);
  repos.tags.delete(tag.id);
  recordActivity(op, { action: "tag.deleted", targetKind: "tag", targetId: tag.id, data });
};

export const undoTagMerged: Inverse = (ctx) => {
  const { op, row } = ctx;
  const { repos } = op;
  const merged = parseData(row, TagMergedData);
  const target = repos.tags.findById(row.targetId);
  if (!target) throw undoConflict(row, "the tag was deleted since");
  if (merged.description && target.description !== merged.description.to) {
    throw undoConflict(row, `${target.name} changed since`, target.name);
  }
  for (const source of merged.sources) assertFree(ctx, source.id, source.name);

  repos.tags.removeLinks(target.id, merged.gainedItemIds);
  if (merged.description) {
    repos.tags.save({
      ...target,
      description: merged.description.from,
      updatedAt: op.runtime.now(),
    });
  }
  for (const source of merged.sources) recreate(op, source.id, source);
};

export const undoTagAccepted: Inverse = ({ op, row }) => {
  const { status } = parseData(row, TagAcceptedData);
  const tag = op.repos.tags.findById(row.targetId);
  if (!tag) throw undoConflict(row, "the tag was deleted since");
  if (tag.status !== status.to) throw undoConflict(row, `${tag.name} changed since`, tag.name);
  const from = status.from ?? "suggested";
  op.repos.tags.setStatus([tag.id], from, op.runtime.now());
  recordActivity(op, {
    action: "tag.updated",
    targetKind: "tag",
    targetId: tag.id,
    data: { status: fieldChange(tag.status, from) },
  });
};

export const undoDuplicateDismissed: Inverse = ({ op, row }) => {
  const { tagIds } = parseData(row, DismissedData);
  const [tagAId, tagBId] = tagIds;
  op.repos.tags.deleteDismissal({ tagAId, tagBId });
};
