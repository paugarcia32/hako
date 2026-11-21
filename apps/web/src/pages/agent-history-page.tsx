import type { SessionUndoResponse } from "@hako/schemas";
import { Button, EmptyState, OperationRow, SessionHeader, Skeleton, useToast } from "@hako/ui";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { SkippedUndosDialog } from "../components/agents/skipped-undos-dialog.js";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { actionsLabel, clockTime, sessionRange, targetsSummary } from "../lib/agent-labels.js";
import { errorMessage } from "../lib/error-message.js";
import { groupOperationsBySession } from "../lib/group-operations.js";
import { hako } from "../lib/hako-client.js";
import type { OperationSessionGroup } from "../models/operation-session-group.js";
import { agentOperationsQuery, invalidateAgents } from "../queries/agent-queries.js";
import { invalidateLibrary } from "../queries/library-queries.js";

type SessionProps = { keyId: string; agentName: string; group: OperationSessionGroup };

function SessionBlock({ keyId, agentName, group }: SessionProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [skipped, setSkipped] = useState<SessionUndoResponse["skipped"]>([]);
  const { session, operations } = group;
  const allUndone = operations.every((op) => op.undoneAt);

  async function undoSession() {
    try {
      const result = await hako.agents.undoSession(keyId, session.id);
      toast.show({ message: `Undid ${actionsLabel(result.undone.length)}`, tone: "success" });
      setSkipped(result.skipped);
    } finally {
      await Promise.all([invalidateAgents(queryClient), invalidateLibrary(queryClient)]);
    }
  }

  return (
    <section className="flex flex-col">
      <SessionHeader
        range={sessionRange(session.startedAt, session.endedAt)}
        count={actionsLabel(session.size)}
        undoDisabled={allUndone}
        onUndo={() => setConfirming(true)}
      />
      <ul className="flex flex-col py-1">
        {operations.map((operation) => {
          const { target, extra } = targetsSummary(operation.targets, operation.targetCount);
          return (
            <OperationRow
              key={operation.id}
              time={clockTime(operation.createdAt)}
              label={operation.label}
              {...(target && { target })}
              extraTargets={extra}
              undone={operation.undoneAt !== undefined}
              onOpen={() =>
                void navigate({
                  to: "/settings/agents/$keyId/operations/$operationId",
                  params: { keyId, operationId: operation.id },
                })
              }
            />
          );
        })}
      </ul>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Undo ${actionsLabel(session.size)} by ${agentName}?`}
        description="Each action is undone on its own, newest first. Actions that changed since are skipped."
        confirmLabel="Undo session"
        onConfirm={undoSession}
      />
      <SkippedUndosDialog skipped={skipped} onClose={() => setSkipped([])} />
    </section>
  );
}

export function AgentHistoryPage() {
  const { keyId } = useParams({ from: "/settings/agents/$keyId" });
  const pages = useInfiniteQuery(agentOperationsQuery(keyId));

  const header = (name?: string, deleted?: boolean) => (
    <header className="flex flex-col gap-1">
      <Link
        to="/settings"
        hash="agents"
        className="w-fit text-tertiary text-xs no-underline hover:underline"
      >
        Settings · Agents
      </Link>
      <h1 className="text-primary text-xl">
        {name ?? "Agent"}
        {deleted && <span className="ml-2 text-sm text-tertiary">Deleted</span>}
      </h1>
    </header>
  );

  if (pages.isPending) {
    return (
      <div className="flex flex-col gap-6">
        {header()}
        <Skeleton variant="row" count={6} />
      </div>
    );
  }
  if (pages.isError) {
    return (
      <div className="flex flex-col gap-6">
        {header()}
        <p role="alert" className="text-danger text-sm">
          {errorMessage(pages.error)}
        </p>
      </div>
    );
  }
  const [first] = pages.data.pages;
  const agent = first?.agent;
  const groups = groupOperationsBySession(pages.data.pages.flatMap((page) => page.operations));

  return (
    <div className="flex flex-col gap-6">
      {header(agent?.name, agent?.deleted)}
      {groups.length === 0 ? (
        <EmptyState
          icon="activity"
          title="Nothing yet"
          description="What this agent changes shows up here."
        />
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <SessionBlock
              key={group.session.id}
              keyId={keyId}
              agentName={agent?.name ?? "this agent"}
              group={group}
            />
          ))}
        </div>
      )}
      {pages.hasNextPage && (
        <Button
          variant="ghost"
          className="w-fit"
          loading={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </div>
  );
}
