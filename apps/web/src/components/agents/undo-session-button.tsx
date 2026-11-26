import type { SessionUndoResponse } from "@hako/schemas";
import { Button, useToast } from "@hako/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { actionsLabel } from "../../lib/agent-labels.js";
import { hako } from "../../lib/hako-client.js";
import { invalidateAgents } from "../../queries/agent-queries.js";
import { invalidateLibrary } from "../../queries/library-queries.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";
import { SkippedUndosDialog } from "./skipped-undos-dialog.js";

type Props = {
  keyId: string;
  sessionId: string;
  agentName: string;
  size: number;
  disabled: boolean;
};

export function UndoSessionButton({ keyId, sessionId, agentName, size, disabled }: Props) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const [skipped, setSkipped] = useState<SessionUndoResponse["skipped"]>([]);

  async function undoSession() {
    try {
      const result = await hako.agents.undoSession(keyId, sessionId);
      toast.show({ message: `Undid ${actionsLabel(result.undone.length)}`, tone: "success" });
      setSkipped(result.skipped);
    } finally {
      await Promise.all([invalidateAgents(queryClient), invalidateLibrary(queryClient)]);
    }
  }

  return (
    <>
      <Button size="sm" icon="undo" disabled={disabled} onClick={() => setConfirming(true)}>
        Undo session
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Undo ${actionsLabel(size)} by ${agentName}?`}
        description="Each action is undone on its own, newest first. Actions that changed since are skipped."
        confirmLabel="Undo session"
        onConfirm={undoSession}
      />
      <SkippedUndosDialog skipped={skipped} onClose={() => setSkipped([])} />
    </>
  );
}
