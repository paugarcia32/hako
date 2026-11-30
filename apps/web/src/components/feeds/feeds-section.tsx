import type { Feed } from "@hako/schemas";
import { IconButton, Menu, SidebarItem, SidebarSection, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useOverlays } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { feedsQuery } from "../../queries/library-queries.js";
import { FeedIcon } from "./feed-icon.js";

function FeedRow({ feed }: { feed: Feed }) {
  const overlays = useOverlays();
  const toast = useToast();

  function refresh() {
    hako.feeds.refresh(feed.id).then(
      () => toast.show({ message: `Refreshing ${feed.title}…` }),
      (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" }),
    );
  }

  return (
    <div className="group/row relative touch:pr-9">
      <SidebarItem
        asChild
        leading={<FeedIcon url={feed.faviconUrl} kind={feed.kind} />}
        label={feed.title}
        {...(feed.unreadCount > 0 && { count: feed.unreadCount, unread: true })}
        trailing={
          feed.failing ? (
            <span
              role="img"
              aria-label="Failing"
              className="size-1.5 shrink-0 rounded-full bg-danger"
            />
          ) : undefined
        }
      >
        <Link to="/feeds/$feedId" params={{ feedId: feed.id }} search={{}} />
      </SidebarItem>
      <div className="absolute top-1/2 right-1 -translate-y-1/2 rounded-sm bg-hover opacity-0 focus-within:opacity-100 group-hover/row:opacity-100 has-aria-expanded:opacity-100 touch:opacity-100 touch:bg-transparent">
        <Menu
          align="end"
          trigger={<IconButton icon="more" label={`Feed ${feed.title} actions`} size="sm" />}
          items={[
            { label: "Rename…", onSelect: () => overlays.openFeedDialog({ kind: "rename", feed }) },
            {
              label: "Change destination…",
              icon: "inbox",
              onSelect: () => overlays.openFeedDialog({ kind: "destination", feed }),
            },
            { label: "Refresh", icon: "refresh", onSelect: refresh },
            { type: "separator" },
            {
              label: "Unsubscribe…",
              icon: "trash",
              danger: true,
              onSelect: () => overlays.openFeedDialog({ kind: "unsubscribe", feed }),
            },
          ]}
        />
      </div>
    </div>
  );
}

export function FeedsSection() {
  const feeds = useQuery(feedsQuery);
  const overlays = useOverlays();
  const unread = feeds.data?.unreadCount ?? 0;

  return (
    <SidebarSection
      label="Feeds"
      collapsible
      action={
        <IconButton icon="plus" label="Add feed" size="sm" onClick={() => overlays.openAddFeed()} />
      }
    >
      {feeds.isError && <p className="px-2 text-danger text-xs">{feeds.error.message}</p>}
      <SidebarItem
        asChild
        icon="rss"
        label="All feeds"
        {...(unread > 0 && { count: unread, unread: true })}
      >
        <Link to="/feeds" search={{}} activeOptions={{ exact: true }} />
      </SidebarItem>
      {feeds.data?.feeds.map((feed) => (
        <FeedRow key={feed.id} feed={feed} />
      ))}
    </SidebarSection>
  );
}
