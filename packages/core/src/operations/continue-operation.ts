import type { Actor } from "../auth/models/actor.js";
import type { OperationDeps } from "./models/operation-deps.js";
import type { OperationScope } from "./models/operation-scope.js";

// Long work done in several transactions (an import) records all of it in one operation,
// opened by `withOperation` at the start. Each call is one more transaction of that operation.
export function continueOperation<T>(
  deps: OperationDeps,
  actor: Actor,
  operationId: string,
  work: (op: OperationScope) => T,
): T {
  return deps.store.transaction((repos) => {
    let label: string | undefined;
    const op: OperationScope = {
      id: operationId,
      actor,
      repos,
      runtime: deps,
      setLabel(next) {
        label = next;
      },
    };
    const result = work(op);
    if (label !== undefined) repos.operations.setLabel(operationId, label);
    return result;
  });
}
