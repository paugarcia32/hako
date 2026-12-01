import { FeedFailingBanner } from "@hako/ui";

const noop = () => {};

export const NotFound = () => (
  <div style={{ maxWidth: 760 }}>
    <FeedFailingBanner
      feedName="Kernel Weekly"
      since="since Nov 12"
      reason="404 Not Found"
      url="kernelweekly.net/feed.xml"
      onRetry={noop}
      onChangeUrl={noop}
      onUnsubscribe={noop}
    />
  </div>
);

export const Retrying = () => (
  <div style={{ maxWidth: 760 }}>
    <FeedFailingBanner
      feedName="Kernel Weekly"
      since="since Nov 12"
      reason="The site refused the feed"
      url="kernelweekly.net/feed.xml"
      retrying
      onRetry={noop}
      onChangeUrl={noop}
      onUnsubscribe={noop}
    />
  </div>
);
