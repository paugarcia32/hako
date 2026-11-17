import type { Repositories } from "@hako/db";
import type { RuntimeDeps } from "../common/models/runtime-deps.js";

export function resolveTagIds(
  repos: Repositories,
  runtime: RuntimeDeps,
  names: string[],
): string[] {
  const existing = new Map(repos.tags.findByNames(names).map((t) => [t.name, t.id]));
  return names.map((name) => {
    const found = existing.get(name);
    if (found) return found;
    const id = runtime.newId();
    repos.tags.insert({ id, name, createdAt: runtime.now() });
    return id;
  });
}
