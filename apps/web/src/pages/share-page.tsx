import { Button, EmptyState, Spinner } from "@hako/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useOverlays } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { routeFileIntake } from "../lib/file-intake-route.js";
import { takePendingShare } from "../lib/pending-share.js";
import { sharedUrl } from "../lib/shared-url.js";
import type { SharePageSearch } from "../models/share-page-search.js";
import type { ShareState } from "../models/share-state.js";
import type { SharedContent } from "../models/shared-content.js";
import { useSaveFile } from "../queries/use-save-file.js";
import { useSaveLink } from "../queries/use-save-link.js";

async function readShare(search: SharePageSearch): Promise<SharedContent | undefined> {
  if (!search.pending) return { ...search, files: [] };
  return takePendingShare(caches, window.location.origin, search.pending);
}

export function SharePage() {
  const search = useSearch({ from: "/share" });
  const navigate = useNavigate();
  const overlays = useOverlays();
  const saveLink = useSaveLink();
  const saveFile = useSaveFile();
  const [state, setState] = useState<ShareState>({ kind: "reading" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function save(label: string, run: () => Promise<void>) {
      setState({ kind: "saving", label });
      try {
        await run();
      } catch (err) {
        setState({ kind: "failed", label, message: errorMessage(err) });
      }
    }

    async function handle() {
      const shared = await readShare(search);
      if (!shared) return setState({ kind: "gone" });
      // TODO(share-many-files): like a drop, only the first file is saved.
      const route = routeFileIntake(shared.files);
      if (route?.kind === "file") {
        return save(route.file.name, () => saveFile(route.file, { replaceRoute: true }));
      }
      if (route?.kind === "import") return overlays.openImport(route.file);
      if (route?.kind === "unsupported") {
        return setState({ kind: "unsupported", fileName: route.file.name });
      }
      const url = sharedUrl(shared);
      if (!url) return setState({ kind: "noLink", text: shared.text });
      return save(url, () => saveLink({ url }, { replaceRoute: true }));
    }

    handle().catch((err: unknown) =>
      setState({ kind: "failed", label: "Shared content", message: errorMessage(err) }),
    );
  }, [search, overlays, saveFile, saveLink]);

  const toInbox = (
    <Button variant="primary" onClick={() => void navigate({ to: "/", replace: true })}>
      Go to Inbox
    </Button>
  );

  switch (state.kind) {
    case "reading":
    case "saving":
      return (
        <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <Spinner label="Saving" />
          {state.kind === "saving" && (
            <p className="break-all text-secondary text-sm">{state.label}</p>
          )}
        </div>
      );
    case "failed":
      return (
        <EmptyState
          title="Couldn't save what you shared"
          description={
            <>
              <span className="block break-all">{state.label}</span>
              {state.message}
            </>
          }
          action={toInbox}
        />
      );
    case "unsupported":
      return (
        <EmptyState
          title="Hako can't read this kind of file"
          description={<span className="break-all">{state.fileName}</span>}
          action={toInbox}
        />
      );
    case "gone":
      return (
        <EmptyState
          title="Nothing to save"
          description="This share was already handled. Share it again to save it."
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
              {state.text && <span className="mt-2 block break-words">{state.text}</span>}
            </>
          }
          action={toInbox}
        />
      );
  }
}
