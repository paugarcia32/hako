import { Button, Kbd, Skeleton, useToast } from "@hako/ui";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { OperationChangeGroup } from "../components/agents/operation-change-group.js";
import { undoBlockedText } from "../lib/agent-labels.js";
import { useShortcut } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { formatDateTime } from "../lib/format.js";
import { groupChangesByTarget } from "../lib/group-changes.js";
import { hako } from "../lib/hako-client.js";
import { invalidateAgents, operationDetailQuery } from "../queries/agent-queries.js";
import { invalidateLibrary } from "../queries/library-queries.js";

const route = "/settings/agents/$keyId/operations/$operationId";

export function OperationDetailPage() {
  const { keyId, operationId } = useParams({ from: route });
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const detail = useQuery(operationDetailQuery(operationId));
  const [undoing, setUndoing] = useState(false);
  const data = detail.data;

  const open = (id: string | undefined) => {
    if (id) void navigate({ to: route, params: { keyId, operationId: id } });
  };
  const back = () => void navigate({ to: "/settings/agent-activity", search: { agent: keyId } });

  async function undo() {
    if (!data?.canUndo || undoing) return;
    setUndoing(true);
    try {
      await hako.operations.undo(operationId);
      toast.show({ message: `Undone: ${data.operation.label}`, tone: "success" });
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    } finally {
      setUndoing(false);
      await Promise.all([invalidateAgents(queryClient), invalidateLibrary(queryClient)]);
    }
  }

  useShortcut("ArrowLeft", "Previous action", () => open(data?.olderId));
  useShortcut("ArrowRight", "Next action", () => open(data?.newerId));
  useShortcut("u", "Undo this action", () => void undo());
  useShortcut("Escape", "Back to the history", back);

  if (detail.isPending) return <Skeleton variant="row" count={4} />;
  if (detail.isError) {
    return (
      <p role="alert" className="text-danger text-sm">
        {errorMessage(detail.error)}
      </p>
    );
  }
  const { agent, operation, changes } = detail.data;
  const { session } = operation;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link
          to="/settings/agent-activity"
          search={{ agent: keyId }}
          className="w-fit text-tertiary text-xs no-underline hover:underline"
        >
          {agent.name}
        </Link>
        <h1 className="text-primary text-xl">{operation.label}</h1>
        <p className="text-tertiary text-xs">
          {formatDateTime(operation.createdAt)} · {session.position} of {session.size} in this
          session
          {operation.undoneAt && ` · Undone ${formatDateTime(operation.undoneAt)}`}
        </p>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          icon="undo"
          loading={undoing}
          disabled={!detail.data.canUndo}
          onClick={() => void undo()}
        >
          Undo
        </Button>
        {detail.data.undoBlockedReason && (
          <span className="text-tertiary text-xs">
            {undoBlockedText[detail.data.undoBlockedReason]}
          </span>
        )}
        <span className="flex-1" />
        <Button
          size="sm"
          variant="ghost"
          disabled={!detail.data.olderId}
          onClick={() => open(detail.data.olderId)}
        >
          <Kbd>←</Kbd> Previous
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={!detail.data.newerId}
          onClick={() => open(detail.data.newerId)}
        >
          Next <Kbd>→</Kbd>
        </Button>
      </div>

      <div className="flex flex-col">
        {changes.length === 0 ? (
          <p className="text-tertiary text-sm">Nothing to show for this action.</p>
        ) : (
          groupChangesByTarget(changes).map((group) => (
            <OperationChangeGroup key={group.key} group={group} />
          ))
        )}
      </div>
    </div>
  );
}
