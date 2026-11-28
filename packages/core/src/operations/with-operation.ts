import { actorRef } from "../activity/actor-ref.js";
import type { Actor } from "../auth/models/actor.js";
import { agentSessionGapMs } from "../settings/agent-session-gap.js";
import type { OperationDeps } from "./models/operation-deps.js";
import type { OperationOptions } from "./models/operation-options.js";
import type { OperationScope } from "./models/operation-scope.js";
import { reportOperation } from "./operation-tracking.js";

// Runs a mutation in one transaction with its `operations` row. An operation that wrote no
// activity (nothing changed) is dropped, so it never shows an Undo.
export function withOperation<T>(
  deps: OperationDeps,
  actor: Actor,
  label: string,
  work: (op: OperationScope) => T,
  options: OperationOptions = {},
): T {
  let finalLabel = label;
  const { result, id, kept } = deps.store.transaction((repos) => {
    const id = deps.newId();
    repos.operations.insert(
      {
        id,
        actor: actorRef(actor),
        ...(actor.kind === "apiKey" && { actorName: actor.name }),
        label,
        createdAt: deps.now(),
        ...(options.undoesOperationId !== undefined && {
          undoesOperationId: options.undoesOperationId,
        }),
      },
      agentSessionGapMs(repos),
    );
    const op: OperationScope = {
      id,
      actor,
      repos,
      runtime: deps,
      setLabel(next) {
        finalLabel = next;
      },
    };
    const result = work(op);
    if (repos.activity.countForOperation(id) === 0) {
      repos.operations.delete(id);
      return { result, id, kept: false };
    }
    if (finalLabel !== label) repos.operations.setLabel(id, finalLabel);
    return { result, id, kept: true };
  });
  if (kept) reportOperation({ id, label: finalLabel });
  return result;
}
