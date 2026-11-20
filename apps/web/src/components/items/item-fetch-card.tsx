import type { ItemDetail } from "@hako/schemas";
import { Button, FetchErrorCard, type FetchErrorFact, useToast } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { errorMessage } from "../../lib/error-message.js";
import { formatDateTime } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { jobErrorText, limitedText, strategyLabel } from "../../lib/job-messages.js";
import { jobStatusLine } from "../../lib/job-row-text.js";
import { itemActiveJobQuery, jobsSummaryQuery } from "../../queries/job-queries.js";
import { useLibraryMutation } from "../../queries/use-library-mutation.js";

type Props = { item: ItemDetail };
type EditProps = Props & { onEditItem(): void; onPasteText(): void };

function EditButtons({ onEditItem, onPasteText }: Omit<EditProps, "item">) {
  return (
    <>
      <Button onClick={onEditItem}>Edit item</Button>
      <Button onClick={onPasteText}>Paste the text…</Button>
    </>
  );
}

function PendingCard({ item }: Props) {
  const active = useQuery(itemActiveJobQuery(item.id, true));
  const summary = useQuery(jobsSummaryQuery);
  const job = active.data?.jobs[0];
  const status = job && jobStatusLine(job, summary.data?.running ?? 0, new Date());
  return (
    <FetchErrorCard
      state="pending"
      title="Fetching this page…"
      {...(status && { explanation: status })}
    />
  );
}

function FailedCard({ item, ...edit }: EditProps) {
  const toast = useToast();
  const showError = (err: unknown) => toast.show({ message: errorMessage(err), tone: "danger" });
  const retry = useLibraryMutation((_: undefined, mutation) =>
    hako.items.refetch(item.id, mutation),
  );
  const keepAsLink = useLibraryMutation((jobId: string, mutation) =>
    hako.jobs.dismiss(jobId, mutation),
  );
  const { fetch } = item;
  const error = fetch?.error ?? (item.fetchError ? { code: item.fetchError } : undefined);
  const text = jobErrorText(error);

  const facts: FetchErrorFact[] = [];
  if (text.response) facts.push({ label: "Response", value: text.response, danger: true });
  if (fetch) {
    facts.push({ label: "Attempts", value: `${fetch.attempts} of ${fetch.maxAttempts} · gave up` });
    if (fetch.lastAttemptAt) {
      facts.push({ label: "Last try", value: formatDateTime(fetch.lastAttemptAt) });
    }
  }

  return (
    <FetchErrorCard
      title="Couldn't fetch this page"
      explanation={text.explanation}
      facts={facts}
      actions={
        <>
          <Button
            variant="primary"
            icon="refresh"
            loading={retry.isPending}
            onClick={() => retry.mutate(undefined, { onError: showError })}
          >
            Retry
          </Button>
          <EditButtons {...edit} />
          {fetch?.jobId && (
            <Button
              variant="ghost"
              loading={keepAsLink.isPending}
              onClick={() => {
                if (fetch.jobId) keepAsLink.mutate(fetch.jobId, { onError: showError });
              }}
            >
              Keep as link only
            </Button>
          )}
        </>
      }
    />
  );
}

function LimitedCard({ item, ...edit }: EditProps) {
  const toast = useToast();
  const retry = useLibraryMutation((_: undefined, mutation) =>
    hako.items.refetch(item.id, mutation),
  );
  const text = limitedText(item.fetchError, item.url);
  const facts: FetchErrorFact[] = [];
  if (item.fetchTried?.length) {
    facts.push({ label: "Tried", value: item.fetchTried.map(strategyLabel).join(", ") });
  }
  if (item.fetch?.lastAttemptAt) {
    facts.push({ label: "Last try", value: formatDateTime(item.fetch.lastAttemptAt) });
  }

  return (
    <FetchErrorCard
      state="limited"
      title="Only the link was saved"
      explanation={text.explanation}
      facts={facts}
      actions={
        <>
          <Button
            icon="refresh"
            loading={retry.isPending}
            onClick={() =>
              retry.mutate(undefined, {
                onError: (err) => toast.show({ message: errorMessage(err), tone: "danger" }),
              })
            }
          >
            Try again
          </Button>
          <EditButtons {...edit} />
        </>
      }
    />
  );
}

export function ItemFetchCard({ item, ...edit }: EditProps) {
  if (item.fetchStatus === "pending") return <PendingCard item={item} />;
  if (item.fetchStatus === "failed") return <FailedCard item={item} {...edit} />;
  if (item.fetchStatus === "limited") return <LimitedCard item={item} {...edit} />;
  return null;
}
