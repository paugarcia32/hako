import type { AppCommand } from "../models/app-command.js";

export function createCommandRegistry() {
  const commands = new Map<string, AppCommand>();
  const listeners = new Set<() => void>();
  let snapshot: AppCommand[] = [];

  function changed() {
    snapshot = [...commands.values()];
    for (const listener of listeners) listener();
  }

  return {
    register(command: AppCommand): () => void {
      commands.set(command.id, command);
      changed();
      return () => {
        if (commands.get(command.id) !== command) return;
        commands.delete(command.id);
        changed();
      };
    },

    list(): AppCommand[] {
      return snapshot;
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
