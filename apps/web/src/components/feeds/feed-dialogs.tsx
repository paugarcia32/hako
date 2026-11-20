import type { UpdateFeed } from "@hako/schemas";
import { Button, Dialog, Select } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import {
  destinationHint,
  destinationOptions,
  destinationValue,
  parseDestination,
} from "../../lib/feed-destination.js";
import { hako } from "../../lib/hako-client.js";
import type { FeedDialogState } from "../../models/feed-dialog-state.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";
import { NameDialog } from "../shared/name-dialog.js";

type Props = { state: FeedDialogState | undefined; onClose(): void };
type DestinationProps = { state: FeedDialogState | undefined; onClose(): void };

function DestinationDialog({ state, onClose }: DestinationProps) {
  const projects = useQuery(projectsQuery);
  const update = useLibraryMutation(
    ({ id, input }: { id: string; input: UpdateFeed }, mutation) =>
      hako.feeds.update(id, input, mutation),
    {},
  );
  const feed = state?.kind === "destination" ? state.feed : undefined;
  const [value, setValue] = useState("feeds");

  useEffect(() => {
    if (feed) setValue(destinationValue(feed));
  }, [feed]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!feed) return;
    await update.mutateAsync({ id: feed.id, input: parseDestination(value) });
    onClose();
  }

  return (
    <Dialog
      open={feed !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          update.reset();
          onClose();
        }
      }}
      title="Change destination"
      description={`Where new posts from ${feed?.title ?? "this feed"} go. Posts already here stay.`}
    >
      <form
        onSubmit={(e) => void handleSubmit(e).catch(() => undefined)}
        className="flex flex-col gap-4"
      >
        <Select
          label="New posts go to"
          hint={destinationHint(value)}
          value={value}
          onValueChange={setValue}
          options={destinationOptions(projects.data)}
          error={update.isError ? errorMessage(update.error) : undefined}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={update.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export function FeedDialogs({ state, onClose }: Props) {
  const navigate = useNavigate();
  const params = useParams({ strict: false });
  const update = useLibraryMutation(
    ({ id, input }: { id: string; input: UpdateFeed }, mutation) =>
      hako.feeds.update(id, input, mutation),
    {},
  );
  const unsubscribe = useLibraryMutation((id: string) => hako.feeds.unsubscribe(id));
  const feed = state?.feed;
  const close = (open: boolean) => {
    if (!open) onClose();
  };

  return (
    <>
      <NameDialog
        open={state?.kind === "rename"}
        onOpenChange={close}
        title="Rename feed"
        label="Name"
        initialName={feed?.title ?? ""}
        submitLabel="Rename"
        onSubmit={async (name) => {
          if (feed) {
            const customTitle = name === feed.feedTitle ? null : name;
            await update.mutateAsync({ id: feed.id, input: { customTitle } });
          }
        }}
      />
      <NameDialog
        open={state?.kind === "url"}
        onOpenChange={close}
        title="Change feed URL"
        label="Feed URL"
        initialName={feed?.url ?? ""}
        submitLabel="Change URL"
        onSubmit={async (url) => {
          if (feed) await update.mutateAsync({ id: feed.id, input: { url } });
        }}
      />
      <DestinationDialog state={state} onClose={onClose} />
      <ConfirmDialog
        open={state?.kind === "unsubscribe"}
        onOpenChange={close}
        title={`Unsubscribe from "${feed?.title ?? ""}"?`}
        description="Its entries go away. Posts you saved stay in your library. This can't be undone."
        confirmLabel="Unsubscribe"
        onConfirm={async () => {
          if (!feed) return;
          await unsubscribe.mutateAsync(feed.id);
          if (params.feedId === feed.id) await navigate({ to: "/feeds", search: {} });
        }}
      />
    </>
  );
}
