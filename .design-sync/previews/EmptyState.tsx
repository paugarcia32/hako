import { Button, EmptyState } from "@hako/ui";

export const InboxZero = () => <EmptyState tone="done" icon="checkCircle" title="Inbox zero" />;

export const WithAction = () => (
  <EmptyState
    icon="rss"
    title="No feeds yet"
    description="Subscribe to a blog or newsletter and new posts land here."
    action={<Button variant="primary" icon="plus">Add feed</Button>}
  />
);

export const NoResults = () => (
  <EmptyState icon="search" title="No results" description="Nothing in Archive matches sqlite backup." />
);
