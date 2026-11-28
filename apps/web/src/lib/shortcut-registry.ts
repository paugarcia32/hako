import type { KeyEventLike } from "../models/key-event-like.js";
import type { ParsedKeys } from "../models/parsed-keys.js";
import type { Shortcut } from "../models/shortcut.js";
import { isTypingTarget } from "./is-typing-target.js";
import { ShortcutConflictError } from "./shortcut-conflict-error.js";

export function parseKeys(keys: string): ParsedKeys {
  const parts = keys.split("+");
  const key = parts.at(-1) ?? "";
  const modifiers = new Set(parts.slice(0, -1));
  return {
    key,
    mod: modifiers.has("mod"),
    shift: modifiers.has("shift"),
    alt: modifiers.has("alt"),
  };
}

const modifierKeys = new Set(["Shift", "Control", "Alt", "Meta"]);

// "g j" is a sequence: press G, then J.
function steps(keys: string): string[] {
  return keys === " " ? [keys] : keys.split(" ");
}

function normalizeStep(keys: string): string {
  const { key, mod, shift, alt } = parseKeys(keys);
  const modified = mod || shift || alt;
  return [mod && "mod", shift && "shift", alt && "alt", modified ? key.toLowerCase() : key]
    .filter(Boolean)
    .join("+");
}

function normalize(keys: string): string {
  return steps(keys).map(normalizeStep).join(" ");
}

function matches(parsed: ParsedKeys, event: KeyEventLike): boolean {
  const modPressed = event.ctrlKey || event.metaKey;
  if (parsed.mod !== modPressed || parsed.alt !== event.altKey) return false;
  if (parsed.mod || parsed.alt || parsed.shift) {
    return parsed.shift === event.shiftKey && event.key.toLowerCase() === parsed.key.toLowerCase();
  }
  return event.key === parsed.key;
}

const sequenceTimeoutMs = 1500;

export function createShortcutRegistry(
  isTyping: (target: EventTarget | null) => boolean = isTypingTarget,
  now: () => number = Date.now,
) {
  const shortcuts = new Map<string, Shortcut>();
  const listeners = new Set<() => void>();
  let snapshot: Shortcut[] = [];
  let sequencesFirst: Shortcut[] = [];
  let pendingPrefix: string | undefined;
  let prefixAt = 0;

  function changed() {
    snapshot = [...shortcuts.values()];
    sequencesFirst = snapshot.toSorted((a, b) => steps(b.keys).length - steps(a.keys).length);
    for (const listener of listeners) listener();
  }

  return {
    register(shortcut: Shortcut): () => void {
      const id = normalize(shortcut.keys);
      const existing = shortcuts.get(id);
      if (existing) throw new ShortcutConflictError(shortcut.keys, existing.label, shortcut.label);
      shortcuts.set(id, shortcut);
      changed();
      return () => {
        if (shortcuts.get(id) !== shortcut) return;
        shortcuts.delete(id);
        changed();
      };
    },

    handle(event: KeyEventLike): boolean {
      if (event.defaultPrevented || modifierKeys.has(event.key)) return false;
      const typing = isTyping(event.target);
      const prefix = now() - prefixAt <= sequenceTimeoutMs ? pendingPrefix : undefined;
      pendingPrefix = undefined;
      for (const shortcut of sequencesFirst) {
        if (typing && !shortcut.allowInInputs) continue;
        const [first, second, ...rest] = steps(shortcut.keys);
        if (!first || rest.length > 0) continue;
        const done = second
          ? prefix === first && matches(parseKeys(second), event)
          : matches(parseKeys(first), event);
        if (!done) continue;
        event.preventDefault();
        shortcut.run();
        return true;
      }
      if (typing) return false;
      for (const shortcut of shortcuts.values()) {
        const [first, second] = steps(shortcut.keys);
        if (!first || !second || !matches(parseKeys(first), event)) continue;
        event.preventDefault();
        pendingPrefix = first;
        prefixAt = now();
        return true;
      }
      return false;
    },

    list(): Shortcut[] {
      return snapshot;
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
