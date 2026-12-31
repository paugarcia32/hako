import type { ItemRecord } from "@hako/db";
import { fieldLines } from "./saved-content.js";

export function describeItem(item: ItemRecord): string {
  const { project, file } = item;
  return fieldLines([
    ["title", item.title],
    ["id", item.id],
    ["url", item.url],
    ["type", file ? `file (${file.kind})` : item.type],
    ["status", item.status],
    ["project", project && `${project.name} (${project.id})`],
    ["tags", item.tags.join(", ")],
    ["suggested tags", item.suggestedTags.join(", ")],
    ["site", item.siteName],
    ["author", item.author],
    ["published", item.publishedAt?.toISOString()],
    ["saved", item.createdAt.toISOString()],
    ["description", item.description],
  ]);
}
