import type { ItemSummary } from "@hako/schemas";
import { fetchErrorMessage } from "../lib/fetch-error-message.js";

type Props = { item: Pick<ItemSummary, "fetchStatus" | "fetchError"> };

export function FetchStatusBadge({ item }: Props) {
  if (item.fetchStatus === "pending") {
    return <span className="animate-pulse text-stone-400 dark:text-stone-500">fetching…</span>;
  }
  if (item.fetchStatus === "failed") {
    return (
      <span
        className="rounded bg-red-100 px-1.5 py-0.5 text-red-800 dark:bg-red-950 dark:text-red-300"
        title={fetchErrorMessage(item.fetchError)}
      >
        failed
      </span>
    );
  }
  return null;
}
