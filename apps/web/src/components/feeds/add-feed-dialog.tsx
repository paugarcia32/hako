import { type DiscoveredFeed, FeedNotFoundDetails } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";
import { Button, Dialog, DiscoveredFeedOption, Icon, Input, Select, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { type FormEvent, useEffect, useId, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import {
  destinationHint,
  destinationOptions,
  parseDestination,
} from "../../lib/feed-destination.js";
import { feedFormat, feedIcon, frequencyLabel } from "../../lib/feed-labels.js";
import { domainOf, formatRowDate } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import type { AddFeedState } from "../../models/add-feed-state.js";
import { projectsQuery } from "../../queries/library-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { open: boolean; initialUrl?: string | undefined; onClose(): void };

const debounceMs = 500;

function shortUrl(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "");
}

function pathOf(url: string): string {
  return URL.canParse(url) ? new URL(url).pathname : url;
}

function hostOf(url: string): string {
  const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  return domainOf(withScheme);
}

function LatestPosts({ feed }: { feed: DiscoveredFeed }) {
  if (feed.latest.length === 0) return null;
  return (
    <section className="flex flex-col gap-2 border-t pt-4">
      <h3 className="text-tertiary text-xs">Latest posts</h3>
      <ul className="flex flex-col gap-2">
        {feed.latest.map((post) => (
          <li key={`${post.title}-${post.url ?? ""}`} className="flex items-center gap-2 text-sm">
            <Icon name={feedIcon(feed.kind)} size="nav" className="shrink-0 text-tertiary" />
            <span className="min-w-0 flex-1 truncate text-primary">{post.title}</span>
            {post.publishedAt && (
              <span className="shrink-0 text-tertiary text-xs">
                {formatRowDate(post.publishedAt)}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AddFeedDialog({ open, initialUrl, onClose }: Props) {
  const navigate = useNavigate();
  const toast = useToast();
  const projects = useQuery(projectsQuery);
  const radioName = useId();
  const [url, setUrl] = useState("");
  const [state, setState] = useState<AddFeedState>({ kind: "idle" });
  const [selectedUrl, setSelectedUrl] = useState<string>();
  const [destination, setDestination] = useState("feeds");
  const subscribe = useLibraryMutation(
    (feed: DiscoveredFeed, mutation) =>
      hako.feeds.subscribe({ url: feed.url, ...parseDestination(destination) }, mutation),
    {},
  );
  const savePage = useLibraryMutation((pageUrl: string) => hako.items.save({ url: pageUrl }));

  useEffect(() => {
    if (open) setUrl(initialUrl ?? "");
  }, [open, initialUrl]);

  useEffect(() => {
    const trimmed = url.trim();
    if (!open || trimmed.length < 4) {
      setState({ kind: "idle" });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState({ kind: "searching" });
      hako.feeds
        .discover(trimmed, controller.signal)
        .then((feeds) => {
          setState({ kind: "found", feeds, host: hostOf(trimmed) });
          setSelectedUrl(feeds[0]?.url);
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          const details =
            err instanceof HakoApiError && err.code === "feed_not_found"
              ? FeedNotFoundDetails.safeParse(err.details)
              : undefined;
          setState(
            details?.success
              ? { kind: "not_found", details: details.data, message: errorMessage(err) }
              : { kind: "error", message: errorMessage(err) },
          );
        });
    }, debounceMs);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [url, open]);

  function close() {
    setUrl("");
    setState({ kind: "idle" });
    setSelectedUrl(undefined);
    setDestination("feeds");
    subscribe.reset();
    onClose();
  }

  const found = state.kind === "found" ? state.feeds : [];
  const selected = found.find((f) => f.url === selectedUrl) ?? found[0];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected || selected.existingFeedId) return;
    const feed = await subscribe.mutateAsync(selected);
    close();
    await navigate({ to: "/feeds/$feedId", params: { feedId: feed.id }, search: {} });
  }

  async function saveToInbox() {
    try {
      await savePage.mutateAsync(url.trim());
      toast.show({ message: "Saved to Inbox", tone: "success" });
      close();
    } catch (err) {
      toast.show({ message: errorMessage(err), tone: "danger" });
    }
  }

  function openExisting(id: string) {
    close();
    void navigate({ to: "/feeds/$feedId", params: { feedId: id }, search: {} });
  }

  const urlError =
    state.kind === "not_found"
      ? "No feed found at this address."
      : state.kind === "error"
        ? state.message
        : subscribe.isError
          ? errorMessage(subscribe.error)
          : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
      title="Add feed"
    >
      <form
        onSubmit={(e) => void handleSubmit(e).catch(() => undefined)}
        className="flex flex-col gap-4"
      >
        <Input
          label="Site or feed URL"
          mono
          required
          autoFocus
          placeholder="example.com"
          value={url}
          hint={
            urlError ? undefined : "A blog, a newsletter archive, a feed file or a YouTube channel."
          }
          error={urlError}
          onChange={(e) => setUrl(e.target.value)}
        />

        {state.kind === "searching" && (
          <p className="flex items-center gap-2 text-sm text-tertiary">
            <Icon name="loader" size="nav" spin />
            Looking for feeds…
          </p>
        )}

        {state.kind === "not_found" && (
          <>
            <p className="-mt-2 pl-6 text-tertiary text-xs">
              Hako checked the page's feed links and the usual paths:{" "}
              <span className="font-mono text-mono-xs">
                {state.details.checked.slice(1).map(pathOf).join(", ")}
              </span>
              .
            </p>
            <section className="flex flex-col gap-2 border-t pt-4">
              <h3 className="text-tertiary text-xs">You can</h3>
              {state.details.homepageUrl && (
                <Button
                  className="justify-start"
                  icon="search"
                  onClick={() => setUrl(state.details.homepageUrl ?? "")}
                >
                  Look on the homepage instead
                  <span className="font-mono text-mono-xs text-tertiary">
                    {shortUrl(state.details.homepageUrl).replace(/\/$/, "")}
                  </span>
                </Button>
              )}
              <Button
                className="justify-start"
                icon="inbox"
                loading={savePage.isPending}
                onClick={() => void saveToInbox()}
              >
                Save this page to Inbox
              </Button>
            </section>
          </>
        )}

        {state.kind === "found" && found.length > 1 && (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-sm text-tertiary">
              Found {found.length} feeds on {state.host}
            </legend>
            {found.map((feed) => (
              <DiscoveredFeedOption
                key={feed.url}
                name={radioName}
                value={feed.url}
                checked={feed.url === selected?.url}
                onSelect={setSelectedUrl}
                title={feed.title}
                url={shortUrl(feed.url)}
                format={feedFormat(feed.kind)}
                detail={frequencyLabel(feed.entryCountPerMonth, feed.lastEntryAt)}
              />
            ))}
          </fieldset>
        )}

        {selected && found.length === 1 && (
          <div className="flex items-center gap-3 rounded-lg border px-4 py-3">
            <Icon name={feedIcon(selected.kind)} size="button" className="text-tertiary" />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="text-primary text-sm-medium">{selected.title}</span>
              <span className="truncate font-mono text-mono-xs text-tertiary">
                {shortUrl(selected.url)} · {feedFormat(selected.kind)}
              </span>
              <span className="text-tertiary text-xs">
                {frequencyLabel(selected.entryCountPerMonth, selected.lastEntryAt)}
              </span>
            </span>
          </div>
        )}

        {selected?.existingFeedId && (
          <p className="flex items-center gap-2 rounded-md border px-4 py-3 text-secondary text-sm">
            <Icon name="checkCircle" size="nav" className="text-success" />
            <span className="flex-1">You already follow this.</span>
            <Button size="sm" onClick={() => openExisting(selected.existingFeedId ?? "")}>
              Open
            </Button>
          </p>
        )}

        {selected && <LatestPosts feed={selected} />}

        {selected && !selected.existingFeedId && (
          <div className="border-t pt-4">
            <Select
              label="New posts go to"
              hint={destinationHint(destination)}
              value={destination}
              onValueChange={setDestination}
              options={destinationOptions(projects.data)}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!selected || Boolean(selected.existingFeedId)}
            loading={subscribe.isPending}
          >
            Subscribe
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
