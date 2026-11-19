import type { Actor } from "../../auth/models/actor.js";

export type UndoService = {
  // Returns the id of the operation that undid it.
  undo(actor: Actor, operationId: string): string;
};
