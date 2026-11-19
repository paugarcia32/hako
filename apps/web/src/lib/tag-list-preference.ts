import { TagListPreference } from "../models/tag-list-preference.js";

const storageKey = "hako:tags-page";
const defaults: TagListPreference = { filter: "all", sort: "most_used" };

export function loadTagListPreference(): TagListPreference {
  try {
    const raw = localStorage.getItem(storageKey);
    return TagListPreference.catch(defaults).parse(raw ? JSON.parse(raw) : defaults);
  } catch {
    return defaults;
  }
}

export function saveTagListPreference(preference: TagListPreference): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(preference));
  } catch {
    // Storage can be blocked; the URL still holds the choice.
  }
}
