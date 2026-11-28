import type { Actor } from "../../auth/models/actor.js";

export type UndoService = {
  undo(actor: Actor, operationId: string): string;
};
