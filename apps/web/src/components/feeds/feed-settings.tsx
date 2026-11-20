import { type FeedRefreshMinutes, feedRefreshChoices } from "@hako/schemas";
import { Button, IconButton, Menu, Select, SettingsRow, useToast } from "@hako/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useOverlays } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { destinationLabel, failureReason, timeAgo } from "../../lib/feed-labels.js";
import { hako } from "../../lib/hako-client.js";
import { feedsQuery, settingsQuery } from "../../queries/library-queries.js";
import { useOpml } from "../../queries/use-opml.js";
import { FeedIcon } from "./feed-icon.js";

function intervalLabel(minutes: number): string {
  return minutes < 60 ? `Every ${minutes} min` : `Every ${minutes / 60} h`;
}

const intervalOptions = feedRefreshChoices.map((m) => ({
  value: String(m),
  label: intervalLabel(m),
}));

function parseInterval(value: string): FeedRefreshMinutes | undefined {
  return feedRefreshChoices.find((m) => String(m) === value);
}

export function FeedRefreshSetting() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const settings = useQuery(settingsQuery);
  const save = useMutation({
    mutationFn: (feedRefreshMinutes: FeedRefreshMinutes) =>
      hako.settings.update({ feedRefreshMinutes }),
    onSuccess: (saved) => {
      queryClient.setQueryData(settingsQuery.queryKey, saved);
      void queryClient.invalidateQueries({ queryKey: ["feeds"] });
      toast.show({
        message: `Feeds refresh ${intervalLabel(saved.feedRefreshMinutes).toLowerCase()}`,
        tone: "success",
      });
    },
    onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
  });

  return (
    <SettingsRow
      label="Refresh interval"
      description="How often Hako checks every feed for new posts."
    >
      <Select
        aria-label="Refresh interval"
        size="sm"
        className="w-32"
        disabled={!settings.data || save.isPending}
        value={String(settings.data?.feedRefreshMinutes ?? 60)}
        options={intervalOptions}
        onValueChange={(value) => {
          const minutes = parseInterval(value);
          if (minutes !== undefined) save.mutate(minutes);
        }}
      />
    </SettingsRow>
  );
}

export function FeedList() {
  const feeds = useQuery(feedsQuery);
  const overlays = useOverlays();
  const toast = useToast();

  if (feeds.isError) {
    return (
      <p role="alert" className="text-danger text-sm">
        {feeds.error.message}
      </p>
    );
  }
  if (feeds.data?.feeds.length === 0) {
    return <p className="py-2 text-sm text-tertiary">You don't follow any feed yet.</p>;
  }

  return (
    <>
      {feeds.data?.feeds.map((feed) => {
        const status = feed.failing
          ? `Failing: ${failureReason(feed.lastError).toLowerCase()}`
          : feed.lastSuccessAt
            ? `Refreshed ${timeAgo(feed.lastSuccessAt)}`
            : "Not refreshed yet";
        return (
          <SettingsRow
            key={feed.id}
            label={
              <span className="flex items-center gap-2">
                <FeedIcon url={feed.faviconUrl} kind={feed.kind} />
                <Link
                  to="/feeds/$feedId"
                  params={{ feedId: feed.id }}
                  search={{}}
                  className="text-primary no-underline hover:underline"
                >
                  {feed.title}
                </Link>
              </span>
            }
            description={`New posts go to ${destinationLabel(feed)} · ${status}`}
          >
            <Menu
              align="end"
              trigger={<IconButton icon="more" label={`Feed ${feed.title} actions`} size="sm" />}
              items={[
                {
                  label: "Rename…",
                  onSelect: () => overlays.openFeedDialog({ kind: "rename", feed }),
                },
                {
                  label: "Change destination…",
                  icon: "inbox",
                  onSelect: () => overlays.openFeedDialog({ kind: "destination", feed }),
                },
                {
                  label: "Change URL…",
                  onSelect: () => overlays.openFeedDialog({ kind: "url", feed }),
                },
                {
                  label: "Refresh",
                  icon: "refresh",
                  onSelect: () =>
                    void hako.feeds.refresh(feed.id).then(
                      () => toast.show({ message: `Refreshing ${feed.title}…` }),
                      (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" }),
                    ),
                },
                { type: "separator" },
                {
                  label: "Unsubscribe…",
                  icon: "trash",
                  danger: true,
                  onSelect: () => overlays.openFeedDialog({ kind: "unsubscribe", feed }),
                },
              ]}
            />
          </SettingsRow>
        );
      })}
    </>
  );
}

export function OpmlSetting() {
  const opml = useOpml();
  return (
    <SettingsRow
      label="Feeds (OPML)"
      description="Move your feed subscriptions from or to another reader. Folders in the file are ignored."
    >
      <input
        ref={opml.input}
        type="file"
        accept=".opml,.xml,text/xml,text/x-opml"
        hidden
        onChange={(e) => opml.onFileChange(e.target.files?.[0])}
      />
      <Button size="sm" icon="upload" loading={opml.importing} onClick={opml.pickFile}>
        Import…
      </Button>
      <Button size="sm" onClick={() => void opml.exportOpml()}>
        Export
      </Button>
    </SettingsRow>
  );
}
