import type { Operation } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";
import { useOperationStack } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { OperationToastOptions } from "../models/operation-toast-options.js";
import { invalidateLibrary } from "./library-queries.js";

const undoToastMs = 8000;

export function useOperationToast() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const stack = useOperationStack();
  const navigate = useNavigate();

  const undo = useCallback(
    async (operation: Operation) => {
      stack.remove(operation.id);
      try {
        await hako.operations.undo(operation.id);
        toast.show({ message: `Undone: ${operation.label}`, tone: "success" });
      } catch (err) {
        toast.show({ message: errorMessage(err), tone: "danger" });
      } finally {
        await invalidateLibrary(queryClient);
      }
    },
    [stack, toast, queryClient],
  );

  const show = useCallback(
    (operation: Operation, options: OperationToastOptions = {}) => {
      stack.push(operation);
      toast.show({
        message: operation.label,
        tone: "success",
        duration: undoToastMs,
        action: { label: "Undo", onClick: () => void undo(operation) },
        ...(options.openTrash && {
          secondaryAction: { label: "Open trash", onClick: () => void navigate({ to: "/trash" }) },
        }),
      });
    },
    [stack, toast, undo, navigate],
  );

  const undoLast = useCallback(async () => {
    const last = stack.pop();
    if (!last) {
      toast.show({ message: "Nothing to undo" });
      return;
    }
    await undo(last);
  }, [stack, toast, undo]);

  return useMemo(() => ({ show, undo, undoLast }), [show, undo, undoLast]);
}
