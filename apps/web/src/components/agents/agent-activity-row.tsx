import type { AgentFeedOperation } from "@hako/schemas";
import { Button, cx, Icon, useToast } from "@hako/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { clockTime, labelParts, targetsSummary, undoneLabel } from "../../lib/agent-labels.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { operationKindIcons } from "../../lib/operation-kind-icons.js";
import { invalidateAgents } from "../../queries/agent-queries.js";
import { invalidateLibrary } from "../../queries/library-queries.js";

type Props = { operation: AgentFeedOperation };

export function AgentActivityRow({ operation }: Props) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const { target, extra } = targetsSummary(operation.targets, operation.targetCount);
  const { undoneAt } = operation;
  const undone = undoneAt !== undefined;
  const parts = labelParts(operation.label);
  const namesTarget = parts.some((part) => part.quoted);
  const nameClass = cx("text-sm-medium", undone ? "text-tertiary" : "text-primary");

  const undo = useMutation({
    mutationFn: () => hako.operations.undo(operation.id),
    onSuccess: () => toast.show({ message: `Undone: ${operation.label}`, tone: "success" }),
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
    onSettled: () => Promise.all([invalidateAgents(queryClient), invalidateLibrary(queryClient)]),
  });

  return (
    <li className="grid grid-cols-[3rem_auto_minmax(0,1fr)] items-center gap-x-3 border-t px-4 py-2.5 sm:grid-cols-[3rem_auto_minmax(0,1fr)_auto]">
      <span className="font-mono text-mono-xs text-tertiary">{clockTime(operation.createdAt)}</span>
      <Icon name={operationKindIcons[operation.kind]} size="nav" className="text-tertiary" />
      <Link
        to="/settings/agents/$keyId/operations/$operationId"
        params={{ keyId: operation.agent.id, operationId: operation.id }}
        className={cx(
          "min-w-0 text-sm",
          undone ? "text-tertiary line-through" : "text-secondary no-underline hover:underline",
        )}
      >
        {parts.map((part, index) =>
          part.quoted ? (
            <span key={index} className={nameClass}>
              {part.text}
            </span>
          ) : (
            part.text
          ),
        )}
        {!namesTarget && target && (
          <>
            {" "}
            <span className={nameClass}>{target}</span>
            {extra > 0 && <span className="text-tertiary"> +{extra}</span>}
          </>
        )}
      </Link>
      {/* TODO(redo): an undone action has no Redo yet. */}
      <span className="col-start-3 mt-1 flex items-center gap-1 sm:col-start-4 sm:mt-0">
        {undoneAt ? (
          <span className="text-tertiary text-xs">{undoneLabel(undoneAt)}</span>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            icon="undo"
            loading={undo.isPending}
            onClick={() => undo.mutate()}
          >
            Undo
          </Button>
        )}
      </span>
    </li>
  );
}
