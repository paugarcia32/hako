import type { TagDuplicateReason, TagSummary } from "@hako/schemas";

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export function creatorName(tag: TagSummary): string | undefined {
  return tag.createdBy.kind === "apiKey" ? tag.createdBy.name : undefined;
}

const reasonLabels: Record<TagDuplicateReason, string> = {
  alias: "Known alias",
  normalized: "Same letters",
  plural: "Plural",
  typo: "One letter apart",
};

export function duplicateReasonLabel(reason: TagDuplicateReason): string {
  return reasonLabels[reason];
}
