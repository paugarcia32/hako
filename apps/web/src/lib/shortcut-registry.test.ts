import { describe, expect, it } from "vitest";
import type { KeyEventLike } from "../models/key-event-like.js";
import { ShortcutConflictError } from "./shortcut-conflict-error.js";
import { createShortcutRegistry } from "./shortcut-registry.js";

const field = new EventTarget();
const page = new EventTarget();
const isTyping = (target: EventTarget | null) => target === field;

function keyEvent(key: string, options: Partial<KeyEventLike> = {}): KeyEventLike {
  let prevented = false;
  return {
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    target: page,
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
    ...options,
  };
}

function setup() {
  const clock = { now: 0 };
  const registry = createShortcutRegistry(isTyping, () => clock.now);
  const calls: string[] = [];
  const add = (keys: string, label: string, allowInInputs = false) =>
    registry.register({ keys, label, allowInInputs, run: () => calls.push(label) });
  return { registry, calls, add, clock };
}

describe("shortcut registry", () => {
  it("runs the shortcut for its key and prevents the default", () => {
    const { registry, calls, add } = setup();
    add("a", "Add item");
    const event = keyEvent("a");
    expect(registry.handle(event)).toBe(true);
    expect(calls).toEqual(["Add item"]);
    expect(event.defaultPrevented).toBe(true);
  });

  it("ignores plain keys while typing in a field", () => {
    const { registry, calls, add } = setup();
    add("/", "Search");
    expect(registry.handle(keyEvent("/", { target: field }))).toBe(false);
    expect(calls).toEqual([]);
  });

  it("runs shortcuts marked for inputs while typing", () => {
    const { registry, calls, add } = setup();
    add("mod+k", "Command palette", true);
    registry.handle(keyEvent("k", { ctrlKey: true, target: field }));
    expect(calls).toEqual(["Command palette"]);
  });

  it("matches mod to either Ctrl or ⌘ and does not fire without it", () => {
    const { registry, calls, add } = setup();
    add("mod+k", "Command palette", true);
    registry.handle(keyEvent("k"));
    registry.handle(keyEvent("k", { metaKey: true }));
    expect(calls).toEqual(["Command palette"]);
  });

  it("does not fire a plain-key shortcut when a modifier is held", () => {
    const { registry, calls, add } = setup();
    add("a", "Add item");
    registry.handle(keyEvent("a", { ctrlKey: true }));
    expect(calls).toEqual([]);
  });

  it("reports a conflict when two shortcuts use the same keys", () => {
    const { add } = setup();
    add("e", "Archive");
    expect(() => add("e", "Edit")).toThrow(ShortcutConflictError);
  });

  it("frees the keys once a shortcut is unregistered", () => {
    const { registry, calls, add } = setup();
    const unregister = add("e", "Archive");
    unregister();
    add("e", "Edit");
    registry.handle(keyEvent("e"));
    expect(calls).toEqual(["Edit"]);
    expect(registry.list().map((s) => s.label)).toEqual(["Edit"]);
  });

  it("runs a two-key sequence only when both keys come one after the other", () => {
    const { registry, calls, add } = setup();
    add("g j", "Background activity");
    add("j", "Next item");

    const first = keyEvent("g");
    registry.handle(first);
    registry.handle(keyEvent("Shift"));
    registry.handle(keyEvent("j"));
    registry.handle(keyEvent("j"));

    expect(first.defaultPrevented).toBe(true);
    expect(calls).toEqual(["Background activity", "Next item"]);
  });

  it("finishes a sequence before a plain key registered earlier", () => {
    const { registry, calls, add } = setup();
    add("a", "Add item");
    add("g a", "Go to all");

    registry.handle(keyEvent("g"));
    registry.handle(keyEvent("a"));

    expect(calls).toEqual(["Go to all"]);
  });

  it("drops a sequence when the second key comes too late", () => {
    const { registry, calls, add, clock } = setup();
    add("g p", "Go to projects");

    registry.handle(keyEvent("g"));
    clock.now += 1600;
    const late = keyEvent("p");
    registry.handle(late);
    registry.handle(keyEvent("g"));
    clock.now += 1400;
    registry.handle(keyEvent("p"));

    expect(late.defaultPrevented).toBe(false);
    expect(calls).toEqual(["Go to projects"]);
  });

  it("does not start a sequence while typing", () => {
    const { registry, calls, add } = setup();
    add("g j", "Background activity");

    registry.handle(keyEvent("g", { target: field }));
    registry.handle(keyEvent("j"));

    expect(calls).toEqual([]);
  });
});
