import { browserExtensionKey } from "@hako/schemas";
import { useSyncExternalStore } from "react";
import { OriginMarkerPreference } from "../models/origin-marker-preference.js";

const storageKey = "hako:origin-markers";
const defaults: OriginMarkerPreference = { extension: true, agents: true };
const listeners = new Set<() => void>();
let current = load();

export function parseOriginMarkerPreference(stored: string | null): OriginMarkerPreference {
  try {
    return OriginMarkerPreference.catch(defaults).parse(stored ? JSON.parse(stored) : defaults);
  } catch {
    return defaults;
  }
}

function load(): OriginMarkerPreference {
  try {
    return parseOriginMarkerPreference(localStorage.getItem(storageKey));
  } catch {
    return defaults;
  }
}

export function storeOriginMarkerPreference(preference: OriginMarkerPreference): void {
  current = preference;
  try {
    localStorage.setItem(storageKey, JSON.stringify(preference));
  } catch {
    // Storage can be blocked (private mode); the choice still applies to this page.
  }
  for (const listener of listeners) listener();
}

export function useOriginMarkerPreference(): OriginMarkerPreference {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => current,
  );
}

// shortcut: the extension is told apart by its key's default name, so a renamed key counts as an agent.
export function showsOriginMarker(
  preference: OriginMarkerPreference,
  agentName: string | undefined,
): agentName is string {
  if (!agentName) return false;
  return agentName === browserExtensionKey.name ? preference.extension : preference.agents;
}
