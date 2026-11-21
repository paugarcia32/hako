import type { Feed, FeedEntry, FeedEntryView } from "@hako/schemas";
import {
  Button,
  EmptyState,
  FeedEntryRow,
  FeedFailingBanner,
  IconButton,
  Menu,
  type MenuEntry,
  SegmentedControl,
  SidePanel,
  Skeleton,
  useToast,
} from "@hako/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FeedIcon } from "../components/feeds/feed-icon.js";
import { ProjectPickerDialog } from "../components/projects/project-picker-dialog.js";
import { useOverlays, useShortcut } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import {
  entryTime,
  failureReason,
  feedIcon,
  savedLabel,
  sinceLabel,
  timeAgo,
} from "../lib/feed-labels.js";
import { groupByDay } from "../lib/group-by-day.js";
import { hako } from "../lib/hako-client.js";
import { feedEntriesQuery, feedsQuery } from "../queries/library-queries.js";
import { useLibraryMutation } from "../queries/use-library-mutation.js";
import { useOpml } from "../queries/use-opml.js";

type ShortcutProps = {
  entries: FeedEntry[];
  active: number;
  onActive(index: number): void;
  onOpen(entry: FeedEntry): void;
  onPreview(entry: FeedEntry): void;
  onSave(entry: FeedEntry): void;
  onToProject(entry: FeedEntry): void;
  onDismiss(entry: FeedEntry): void;
  onToggleRead(entry: FeedEntry): void;
  onMarkAllRead(): void;
};

function EntryShortcuts({
  entries,
  active,
  onActive,
  onOpen,
  onPreview,
  onSave,
  onToProject,
  onDismiss,
  onToggleRead,
  onMarkAllRead,
}: ShortcutProps) {
  const current = entries[active];
  const withCurrent = (run: (entry: FeedEntry) => void) => () => {
    if (current) run(current);
  };
  useShortcut("j", "Next entry", () => onActive(Math.min(active + 1, entries.length - 1)));
  useShortcut("k", "Previous entry", () => onActive(Math.max(active - 1, 0)));
  useShortcut("Enter", "Open original", () => {
    // Enter on a focused control keeps doing what the control does.
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement || focused instanceof HTMLAnchorElement) {
      focused.click();
      return;
    }
    if (current) onOpen(current);
  });
  useShortcut(" ", "Preview entry", withCurrent(onPreview));
  useShortcut("s", "Save entry", withCurrent(onSave));
  useShortcut("m", "Save entry to a project", withCurrent(onToProject));
  useShortcut("e", "Dismiss entry", withCurrent(onDismiss));
  useShortcut("r", "Toggle read", withCurrent(onToggleRead));
  useShortcut("shift+a", "Mark all read", onMarkAllRead);
  return null;
}

function SavedLink({ entry }: { entry: FeedEntry }) {
  const label = savedLabel(entry);
  if (!label || !entry.item) return null;
  return entry.item.state === "live" ? (
    <Link
      to="/items/$itemId"
      params={{ itemId: entry.item.id }}
      search={{}}
      className="text-secondary no-underline hover:text-primary"
    >
      {label}
    </Link>
  ) : (
    <span>{label}</span>
  );
}

function EntryPreview({
  entry,
  onClose,
  onSave,
}: {
  entry: FeedEntry;
  onClose(): void;
  onSave(): void;
}) {
  const saved = savedLabel(entry);
  return (
    <div className="fixed inset-y-0 right-0 z-40 flex max-w-full shadow-dialog">
      <SidePanel
        label="Entry preview"
        crumb={
          <>
            <FeedIcon url={entry.feed.faviconUrl} kind={entry.feed.kind} />
            <span className="truncate">{entry.feed.title}</span>
          </>
        }
        onClose={onClose}
        footer={
          <div className="flex items-center justify-end gap-2">
            {entry.url && (
              <a
                href={entry.url}
                target="_blank"
                rel="noreferrer"
                className="text-accent text-sm-medium no-underline hover:underline"
              >
                Open original
              </a>
            )}
            {saved ? (
              <span className="text-secondary text-sm">{saved}</span>
            ) : (
              <Button variant="primary" icon="inbox" kbd="s" onClick={onSave}>
                Save
              </Button>
            )}
          </div>
        }
      >
        <article className="flex flex-col gap-4">
          {entry.imageUrl && (
            <img
              src={entry.imageUrl}
              alt=""
              className="w-full rounded-md"
              referrerPolicy="no-referrer"
            />
          )}
          <h2 className="text-primary text-reader-h2">{entry.title}</h2>
          <p className="text-tertiary text-xs">
            {entry.author && `${entry.author} · `}
            {entryTime(entry.publishedAt)}
          </p>
          {entry.summary ? (
            <p className="text-reader-body text-secondary">{entry.summary}</p>
          ) : (
            <p className="text-sm text-tertiary">This entry has no summary.</p>
          )}
        </article>
      </SidePanel>
    </div>
  );
}

function headerSubtitle(feeds: Feed[], feed: Feed | undefined, lastRefreshedAt?: string): string {
  if (feed) {
    const refreshed = feed.lastSuccessAt
      ? `refreshed ${timeAgo(feed.lastSuccessAt)}`
      : "not refreshed yet";
    return `${feed.url.replace(/^https?:\/\//, "")} · ${refreshed}`;
  }
  const refreshed = lastRefreshedAt ? ` · refreshed ${timeAgo(lastRefreshedAt)}` : "";
  return `${feeds.length} feed${feeds.length === 1 ? "" : "s"}${refreshed} · entries stay here until you save or dismiss them`;
}

export function FeedsPage() {
  const params = useParams({ strict: false });
  const feedId = params.feedId;
  const search = useSearch({ strict: false });
  const view: FeedEntryView = search.view ?? "unread";
  const navigate = useNavigate();
  const overlays = useOverlays();
  const toast = useToast();
  const opml = useOpml();
  const feeds = useQuery(feedsQuery);
  const entriesQuery = useInfiniteQuery(feedEntriesQuery(view, feedId));
  const [active, setActive] = useState(0);
  const [previewId, setPreviewId] = useState<string>();
  const [pickingFor, setPickingFor] = useState<FeedEntry>();

  const feed = feedId ? feeds.data?.feeds.find((f) => f.id === feedId) : undefined;
  const allFeeds = feeds.data?.feeds ?? [];
  const failing = allFeeds.filter((f) => f.failing && (!feedId || f.id === feedId));
  const entries = entriesQuery.data?.pages.flatMap((page) => page.entries) ?? [];
  const unreadCount = feed ? feed.unreadCount : (feeds.data?.unreadCount ?? 0);
  const preview = entries.find((e) => e.id === previewId);
  const showError = (err: Error) => toast.show({ message: errorMessage(err), tone: "danger" });

  useEffect(() => setActive(0), [feedId, view]);

  const markRead = useLibraryMutation(({ ids, read }: { ids: string[]; read: boolean }, mutation) =>
    hako.feedEntries.markRead(ids, read, mutation),
  );
  const toggleRead = useLibraryMutation(
    ({ ids, read }: { ids: string[]; read: boolean }, mutation) =>
      hako.feedEntries.markRead(ids, read, mutation),
    {},
  );
  const markAll = useLibraryMutation(
    (before: string, mutation) => hako.feedEntries.markAllRead(before, feedId, mutation),
    {},
  );
  const save = useLibraryMutation(
    ({ id, projectId }: { id: string; projectId?: string }, mutation) =>
      hako.feedEntries.save(id, projectId, mutation),
    {},
  );
  const dismiss = useLibraryMutation(
    (ids: string[], mutation) => hako.feedEntries.dismiss(ids, mutation),
    {},
  );
  const undismiss = useLibraryMutation(
    (ids: string[], mutation) => hako.feedEntries.undismiss(ids, mutation),
    {},
  );

  function setView(next: string) {
    const parsed: FeedEntryView = next === "all" || next === "dismissed" ? next : "unread";
    void navigate({ to: ".", search: parsed === "unread" ? {} : { view: parsed } });
  }

  function markOpened(entry: FeedEntry) {
    if (!entry.readAt) markRead.mutate({ ids: [entry.id], read: true }, { onError: showError });
  }

  function openEntry(entry: FeedEntry) {
    if (entry.url) window.open(entry.url, "_blank", "noopener,noreferrer");
    markOpened(entry);
  }

  function previewEntry(entry: FeedEntry) {
    setPreviewId(entry.id);
    markOpened(entry);
  }

  function saveEntry(entry: FeedEntry, projectId?: string) {
    if (entry.outcome === "saved") return;
    save.mutate({ id: entry.id, ...(projectId && { projectId }) }, { onError: showError });
  }

  function dismissEntry(entry: FeedEntry) {
    if (entry.outcome === "dismissed") undismiss.mutate([entry.id], { onError: showError });
    else dismiss.mutate([entry.id], { onError: showError });
  }

  function markAllRead() {
    const before = new Date(entriesQuery.dataUpdatedAt || Date.now()).toISOString();
    markAll.mutate(before, { onError: showError });
  }

  function refresh() {
    const request = feedId ? hako.feeds.refresh(feedId) : hako.feeds.refreshAll();
    request.then(
      () => toast.show({ message: feed ? `Refreshing ${feed.title}…` : "Refreshing all feeds…" }),
      showError,
    );
  }

  const menu: MenuEntry[] = [
    { label: feed ? "Refresh" : "Refresh all", icon: "refresh", onSelect: refresh },
    {
      label: "Show dismissed",
      checked: view === "dismissed",
      onSelect: () => setView(view === "dismissed" ? "unread" : "dismissed"),
    },
    ...(feed
      ? [
          { type: "separator" as const },
          { label: "Rename…", onSelect: () => overlays.openFeedDialog({ kind: "rename", feed }) },
          {
            label: "Change destination…",
            icon: "inbox" as const,
            onSelect: () => overlays.openFeedDialog({ kind: "destination", feed }),
          },
          {
            label: "Unsubscribe…",
            icon: "trash" as const,
            danger: true,
            onSelect: () => overlays.openFeedDialog({ kind: "unsubscribe", feed }),
          },
        ]
      : [
          { type: "separator" as const },
          { label: "Import OPML…", icon: "upload" as const, onSelect: opml.pickFile },
          { label: "Export OPML", onSelect: () => void opml.exportOpml() },
        ]),
  ];

  const busy = save.isPending || dismiss.isPending || undismiss.isPending;
  const noFeeds = feeds.isSuccess && allFeeds.length === 0;
  let index = -1;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <h1 className="flex items-baseline gap-3 text-primary text-xl">
            <span className="truncate">{feed?.title ?? (feedId ? "Feed" : "All feeds")}</span>
            <span className="shrink-0 text-base text-tertiary">{unreadCount} unread</span>
          </h1>
          {feeds.data && (
            <p className="truncate text-sm text-tertiary">
              {headerSubtitle(allFeeds, feed, feeds.data.lastRefreshedAt)}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <SegmentedControl
            label="Entries"
            value={view === "dismissed" ? "" : view}
            onValueChange={setView}
            options={[
              { value: "unread", label: "Unread" },
              { value: "all", label: "All" },
            ]}
          />
          <Button icon="check" kbd="⇧A" loading={markAll.isPending} onClick={markAllRead}>
            Mark all read
          </Button>
          <Button variant="primary" icon="plus" onClick={() => overlays.openAddFeed()}>
            Add feed
          </Button>
          <Menu
            align="end"
            trigger={<IconButton icon="more" label="Feed actions" />}
            items={menu}
          />
        </div>
      </header>

      <input
        ref={opml.input}
        type="file"
        accept=".opml,.xml,text/xml,text/x-opml"
        hidden
        onChange={(e) => opml.onFileChange(e.target.files?.[0])}
      />

      {failing.map((f) => (
        <FeedFailingBanner
          key={f.id}
          feedName={f.title}
          {...(sinceLabel(f) && { since: sinceLabel(f) })}
          reason={failureReason(f.lastError)}
          url={f.url.replace(/^https?:\/\//, "")}
          onRetry={() =>
            hako.feeds
              .refresh(f.id)
              .then(() => toast.show({ message: `Retrying ${f.title}…` }), showError)
          }
          onChangeUrl={() => overlays.openFeedDialog({ kind: "url", feed: f })}
          onUnsubscribe={() => overlays.openFeedDialog({ kind: "unsubscribe", feed: f })}
        />
      ))}

      {view === "dismissed" && (
        <p className="flex items-center gap-2 text-sm text-tertiary">
          Showing dismissed entries.
          <Button size="sm" variant="link" onClick={() => setView("unread")}>
            Back to unread
          </Button>
        </p>
      )}

      {noFeeds ? (
        <EmptyState
          icon="rss"
          title="No feeds yet"
          description="Follow blogs, newsletters and YouTube channels. New posts show up here to skim."
          action={
            <span className="flex gap-2">
              <Button variant="primary" icon="plus" onClick={() => overlays.openAddFeed()}>
                Add feed
              </Button>
              <Button icon="upload" loading={opml.importing} onClick={opml.pickFile}>
                Import OPML…
              </Button>
            </span>
          }
        />
      ) : entriesQuery.isPending ? (
        <Skeleton variant="row" count={8} />
      ) : entriesQuery.isError ? (
        <EmptyState
          icon="alert"
          title="Couldn't load entries"
          description={errorMessage(entriesQuery.error)}
        />
      ) : entries.length === 0 ? (
        <EmptyState
          tone="done"
          title={view === "unread" ? "All caught up" : "Nothing here"}
          description={
            view === "unread"
              ? "No unread entries. New posts show up here when the feeds refresh."
              : "No entries to show."
          }
        />
      ) : (
        <>
          <EntryShortcuts
            entries={entries}
            active={active}
            onActive={setActive}
            onOpen={openEntry}
            onPreview={previewEntry}
            onSave={(entry) => saveEntry(entry)}
            onToProject={setPickingFor}
            onDismiss={dismissEntry}
            onToggleRead={(entry) =>
              toggleRead.mutate({ ids: [entry.id], read: !entry.readAt }, { onError: showError })
            }
            onMarkAllRead={markAllRead}
          />
          {groupByDay(entries, (entry) => entry.publishedAt).map((group) => (
            <section key={group.key} aria-label={group.label} className="flex flex-col gap-1">
              <h2 className="text-sm text-tertiary">{group.label}</h2>
              <ul className="-mx-3 flex flex-col gap-px">
                {group.items.map((entry) => {
                  index += 1;
                  const position = index;
                  const decided = entry.outcome !== "none";
                  const saved = savedLabel(entry);
                  return (
                    <FeedEntryRow
                      key={entry.id}
                      feedName={entry.feed.title}
                      feedIcon={feedIcon(entry.feed.kind)}
                      title={entry.title}
                      {...(entry.url && { href: entry.url })}
                      summary={
                        entry.feed.kind === "youtube"
                          ? `YouTube${entry.summary ? ` · ${entry.summary}` : ""}`
                          : entry.summary
                      }
                      time={entryTime(entry.publishedAt)}
                      unread={!entry.readAt}
                      active={position === active}
                      busy={busy}
                      {...(saved && { saved: <SavedLink entry={entry} /> })}
                      onOpen={() => markOpened(entry)}
                      onFocusRow={() => setActive(position)}
                      {...(!decided && entry.url && { onSave: () => saveEntry(entry) })}
                      {...(!decided && entry.url && { onToProject: () => setPickingFor(entry) })}
                      {...(entry.outcome !== "saved" && { onDismiss: () => dismissEntry(entry) })}
                    />
                  );
                })}
              </ul>
            </section>
          ))}
          {entriesQuery.hasNextPage && (
            <div>
              <Button
                loading={entriesQuery.isFetchingNextPage}
                onClick={() => void entriesQuery.fetchNextPage()}
              >
                Load more
              </Button>
            </div>
          )}
        </>
      )}

      {preview && (
        <EntryPreview
          entry={preview}
          onClose={() => setPreviewId(undefined)}
          onSave={() => saveEntry(preview)}
        />
      )}
      <ProjectPickerDialog
        open={pickingFor !== undefined}
        title="Save to project"
        {...(pickingFor && { description: pickingFor.title })}
        submitLabel="Save"
        busy={save.isPending}
        onClose={() => setPickingFor(undefined)}
        onPick={(projectId) => {
          if (pickingFor) saveEntry(pickingFor, projectId);
          setPickingFor(undefined);
        }}
      />
    </div>
  );
}
