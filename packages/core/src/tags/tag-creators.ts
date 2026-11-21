import type { Repositories, TagWithStats } from "@hako/db";
import type { TagCreator } from "@hako/schemas";
import { apiKeyIdOf, deletedKeyName } from "../activity/actor-ref.js";
import type { TagDetails } from "./models/tag-details.js";

export function withCreators(repos: Repositories, tags: TagWithStats[]): TagDetails[] {
  const ids = [...new Set(tags.flatMap((t) => apiKeyIdOf(t.createdBy) ?? []))];
  const names = new Map(repos.apiKeys.findByIds(ids).map((k) => [k.id, k.name]));
  return tags.map((tag) => {
    const id = apiKeyIdOf(tag.createdBy);
    const creator: TagCreator =
      id === undefined
        ? { kind: "user" }
        : { kind: "apiKey", id, name: names.get(id) || deletedKeyName };
    return { ...tag, creator };
  });
}
