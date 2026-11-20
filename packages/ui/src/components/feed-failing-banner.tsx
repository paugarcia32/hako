import { Button } from "./button.js";
import { Icon } from "./icon.js";

type Props = {
  feedName: string;
  // "since Nov 12", or nothing when the feed never refreshed.
  since?: string;
  reason: string;
  url: string;
  retrying?: boolean;
  onRetry(): void;
  onChangeUrl(): void;
  onUnsubscribe(): void;
};

export function FeedFailingBanner({
  feedName,
  since,
  reason,
  url,
  retrying,
  onRetry,
  onChangeUrl,
  onUnsubscribe,
}: Props) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-center"
    >
      <p className="flex min-w-0 flex-1 items-start gap-3 text-secondary text-sm">
        <Icon name="alert" size="button" className="shrink-0 text-danger" />
        <span className="min-w-0">
          <span className="text-primary text-sm-medium">{feedName}</span>{" "}
          {since ? `hasn't refreshed ${since}` : "hasn't refreshed yet"} ·{" "}
          <span className="font-mono text-danger text-mono-xs">{reason}</span> at{" "}
          <span className="break-all font-mono text-mono-xs">{url}</span>
        </span>
      </p>
      <span className="flex shrink-0 items-center gap-2">
        <Button size="sm" icon="refresh" loading={retrying} onClick={onRetry}>
          Retry
        </Button>
        <Button size="sm" onClick={onChangeUrl}>
          Change URL…
        </Button>
        <Button size="sm" variant="danger" onClick={onUnsubscribe}>
          Unsubscribe
        </Button>
      </span>
    </div>
  );
}
