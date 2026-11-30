import { Button, EmptyState, Spinner } from "@hako/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { sharedUrl } from "../lib/shared-url.js";
import type { ShareState } from "../models/share-state.js";
import { useSaveLink } from "../queries/use-save-link.js";

export function SharePage() {
  const shared = useSearch({ from: "/share" });
  const navigate = useNavigate();
  const saveLink = useSaveLink();
  const url = sharedUrl(shared);
  const [state, setState] = useState<ShareState>(
    url ? { kind: "saving", url } : { kind: "noLink" },
  );
  const started = useRef(false);

  useEffect(() => {
    if (!url || started.current) return;
    started.current = true;
    saveLink(url, { replaceRoute: true }).catch((err: unknown) =>
      setState({ kind: "failed", url, message: errorMessage(err) }),
    );
  }, [url, saveLink]);

  const toInbox = (
    <Button variant="primary" onClick={() => void navigate({ to: "/", replace: true })}>
      Go to Inbox
    </Button>
  );

  switch (state.kind) {
    case "saving":
      return (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Spinner label="Saving" />
          <p className="break-all text-secondary text-sm">{state.url}</p>
        </div>
      );
    case "failed":
      return (
        <EmptyState
          title="Couldn't save the link"
          description={
            <>
              <span className="block break-all">{state.url}</span>
              {state.message}
            </>
          }
          action={toInbox}
        />
      );
    case "noLink":
      return (
        <EmptyState
          title="Nothing to save"
          description={
            <>
              The shared text has no link.
              {shared.text && <span className="mt-2 block break-words">{shared.text}</span>}
            </>
          }
          action={toInbox}
        />
      );
  }
}
