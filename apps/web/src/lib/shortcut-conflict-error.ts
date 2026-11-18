export class ShortcutConflictError extends Error {
  override name = "ShortcutConflictError";

  constructor(keys: string, existing: string, added: string) {
    super(`Shortcut "${keys}" is used by both "${existing}" and "${added}"`);
  }
}
