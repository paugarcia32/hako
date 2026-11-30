import type { Operation } from "@hako/schemas";
import { useToast } from "@hako/ui";
import { useNavigate } from "@tanstack/react-router";
import { useCallback, useRef } from "react";
import { useOperationStack } from "../lib/app-context.js";
import type { SaveLinkOptions } from "../models/save-link-options.js";
import { useOperationToast } from "./use-operation-toast.js";

export function useSavedItemFeedback() {
  const navigate = useNavigate();
  const toast = useToast();
  const stack = useOperationStack();
  const operations = useOperationToast();
  const lastOperation = useRef<Operation>(undefined);

  const onOperation = useCallback((operation: Operation) => {
    lastOperation.current = operation;
  }, []);

  const afterSave = useCallback(
    (
      itemId: string,
      created: boolean,
      restoredFromTrash: boolean,
      { replaceRoute = false }: SaveLinkOptions = {},
    ) => {
      if (!created && !restoredFromTrash) {
        void navigate({
          to: "/items/$itemId",
          params: { itemId },
          search: { existing: true },
          replace: replaceRoute,
        });
        return;
      }
      if (replaceRoute) void navigate({ to: "/", replace: true });
      const operation = lastOperation.current;
      lastOperation.current = undefined;
      if (operation) stack.push(operation);
      toast.show({
        message: restoredFromTrash ? "Restored from trash" : "Saved to Inbox",
        tone: "success",
        duration: 8000,
        ...(operation && {
          action: { label: "Undo", onClick: () => void operations.undo(operation) },
        }),
        secondaryAction: {
          label: "Open",
          onClick: () => void navigate({ to: "/items/$itemId", params: { itemId } }),
        },
      });
    },
    [navigate, stack, toast, operations],
  );

  return { onOperation, afterSave };
}
