import type { Repositories } from "@hako/db";
import { agentSource, parseQuery, userSource } from "@hako/query";
import type { BrokenRef } from "@hako/schemas";
import { normalizeTagName } from "../tags/normalize-tag-names.js";

function missingTags(repos: Repositories, names: string[]): string[] {
  const found = new Set(repos.tags.findByNames(names.map(normalizeTagName)).map((t) => t.name));
  return names.filter((name) => !found.has(normalizeTagName(name)));
}

function missingKeys(repos: Repositories, values: string[]): string[] {
  const keyNames = values.filter((v) => ![userSource, agentSource].includes(v.toLowerCase()));
  const found = new Set(repos.apiKeys.findByNames(keyNames).map((k) => k.name.toLowerCase()));
  return keyNames.filter((name) => !found.has(name.toLowerCase()));
}

export function findBrokenRefs(repos: Repositories, query: string): BrokenRef[] {
  const refs: BrokenRef[] = [];
  const add = (key: BrokenRef["key"], value: string) => {
    if (!refs.some((r) => r.key === key && r.value.toLowerCase() === value.toLowerCase())) {
      refs.push({ key, value });
    }
  };
  for (const filter of parseQuery(query).filters) {
    if (filter.kind === "tag")
      for (const name of missingTags(repos, filter.values)) add("tag", name);
    if (filter.kind === "project") {
      for (const name of filter.values) if (!repos.projects.findByName(name)) add("project", name);
    }
    if (filter.kind === "source") {
      for (const name of missingKeys(repos, filter.values)) add("source", name);
    }
  }
  return refs;
}
