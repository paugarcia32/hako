import { type ActivityRecord, type OperationRecord, type Repositories, userRef } from "@hako/db";
import { apiKeyIdOf } from "../activity/actor-ref.js";
import { activityActions } from "../activity/models/activity-action.js";
import { assertUser } from "../auth/assert-user.js";
import { ConflictError, ForbiddenError, notFound } from "../errors.js";
import { withOperation } from "../operations/with-operation.js";
import { createDeletion } from "../trash/trash-actions.js";
import { inverses, notUndoable } from "./inverses.js";
import type { Inverse } from "./models/inverse.js";
import type { UndoService } from "./models/undo-service.js";
import type { UndoServiceDeps } from "./models/undo-service-deps.js";

export const undoWindowMs = 60 * 60 * 1000;

function inverseOf(row: ActivityRecord): Inverse | undefined {
  const action = activityActions.find((a) => a === row.action);
  const inverse = action && inverses[action];
  return inverse === notUndoable ? undefined : inverse;
}

export function rowsAreUndoable(rows: ActivityRecord[]): boolean {
  return rows.length > 0 && rows.every((row) => inverseOf(row) !== undefined);
}

function assertUndoable(repos: Repositories, operation: OperationRecord, now: Date): void {
  const byUser = operation.actor === userRef;
  if (!byUser && apiKeyIdOf(operation.actor) === undefined) {
    throw new ForbiddenError(
      "undo_not_allowed",
      "Only changes made in the web app or by an agent can be undone",
      { id: operation.id },
    );
  }
  if (operation.undoesOperationId) {
    throw new ConflictError("undo_not_supported", "An undo can't be undone", { id: operation.id });
  }
  if (operation.undoneAt) {
    throw new ConflictError("already_undone", "This change was already undone", {
      id: operation.id,
    });
  }
  // Agents' changes are undone from their history at any age; each inverse checks for conflicts.
  if (byUser && now.getTime() - operation.createdAt.getTime() > undoWindowMs) {
    throw new ConflictError("undo_expired", "Changes can only be undone for an hour", {
      id: operation.id,
    });
  }
  const rows = repos.activity.listForOperation(operation.id);
  if (!rowsAreUndoable(rows)) {
    throw new ConflictError("not_undoable", "This change can't be undone", { id: operation.id });
  }
}

export function createUndoService(deps: UndoServiceDeps): UndoService {
  const { store } = deps;

  return {
    undo(actor, operationId) {
      assertUser(actor);
      const operation = store.operations.findById(operationId);
      if (!operation) {
        throw notFound("operation", operationId);
      }
      return withOperation(
        deps,
        actor,
        `Undid: ${operation.label}`,
        (op) => {
          const { repos } = op;
          const current = repos.operations.findById(operationId) ?? operation;
          assertUndoable(repos, current, deps.now());
          let fallback: string | undefined;
          const fallbackDeletion = () => {
            fallback ??= createDeletion(op);
            return fallback;
          };
          const rows = repos.activity.listForOperation(operationId).reverse();
          for (const row of rows) {
            inverseOf(row)?.({ op, row, enqueue: deps.enqueue, fallbackDeletion });
          }
          repos.operations.markUndone(operationId, deps.now());
          return op.id;
        },
        { undoesOperationId: operationId },
      );
    },
  };
}
