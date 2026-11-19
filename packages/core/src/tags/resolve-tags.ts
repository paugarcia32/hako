import { type Repositories, tagNameKey } from "@hako/db";
import { actorRef } from "../activity/actor-ref.js";
import type { OperationScope } from "../operations/models/operation-scope.js";
import type { ResolvedTags } from "./models/resolved-tags.js";
import { normalizeTagNames } from "./normalize-tag-names.js";
import { newTagStatus } from "./tag-creator.js";

export function resolveTagNames(repos: Repositories, names: string[]): ResolvedTags {
  const normalized = normalizeTagNames(names);
  const existing = repos.tags.findByNames(normalized);
  const byKey = new Map(existing.map((t) => [tagNameKey(t.name), t]));
  return {
    names: normalized.map((name) => byKey.get(tagNameKey(name))?.name ?? name),
    existing,
    missing: normalized.filter((name) => !byKey.has(tagNameKey(name))),
  };
}

// Ids for the names, creating the missing tags on the fly as the actor's.
export function resolveTagIds(op: OperationScope, names: string[]): string[] {
  const { repos, runtime, actor } = op;
  const existing = new Map(repos.tags.findByNames(names).map((t) => [tagNameKey(t.name), t.id]));
  return names.map((name) => {
    const found = existing.get(tagNameKey(name));
    if (found) return found;
    const id = runtime.newId();
    const now = runtime.now();
    repos.tags.insert({
      id,
      name,
      createdBy: actorRef(actor),
      status: newTagStatus(actor),
      createdAt: now,
      updatedAt: now,
    });
    existing.set(tagNameKey(name), id);
    return id;
  });
}
