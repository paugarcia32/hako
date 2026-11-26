import type { ImportEntryOutcome } from "@hako/schemas";
import { Button, EmptyState, ProgressBar, Skeleton, Tabs, TabsPanel } from "@hako/ui";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { ConfirmDialog } from "../components/shared/confirm-dialog.js";
import { errorMessage } from "../lib/error-message.js";
import { formatDateTime } from "../lib/format.js";
import { importPollInterval } from "../lib/import-poll.js";
import {
  entryReasonText,
  fetchProgressText,
  importFormatLabel,
  importProgress,
  importStatusLine,
  resultLines,
} from "../lib/import-text.js";
import { importEntriesQuery, importQuery } from "../queries/import-queries.js";
import { useImportActions } from "../queries/use-import-actions.js";

type EntryListProps = { id: string; outcome: ImportEntryOutcome; poll: number | false };

const entryTabs: { value: ImportEntryOutcome; label: string }[] = [
  { value: "invalid", label: "Invalid" },
  { value: "failed", label: "Failed" },
  { value: "skipped", label: "Skipped" },
];

const emptyTexts: Record<string, string> = {
  invalid: "No invalid entries.",
  failed: "No entries failed.",
  skipped: "No entries were skipped.",
};

function EntryList({ id, outcome, poll }: EntryListProps) {
  const pages = useInfiniteQuery(importEntriesQuery(id, outcome, poll));
  if (pages.isPending) return <Skeleton variant="row" count={3} />;
  if (pages.isError) {
    return (
      <p role="alert" className="text-danger text-sm">
        {errorMessage(pages.error)}
      </p>
    );
  }
  const entries = pages.data.pages.flatMap((page) => page.entries);
  if (entries.length === 0) {
    return <p className="py-4 text-sm text-tertiary">{emptyTexts[outcome]}</p>;
  }
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col divide-y">
        {entries.map((entry) => (
          <li key={entry.id} className="flex flex-col gap-0.5 py-2">
            <span className="truncate text-primary text-sm">{entry.title ?? entry.url}</span>
            {entry.title && (
              <span className="truncate font-mono text-mono-xs text-tertiary">{entry.url}</span>
            )}
            <span className="text-secondary text-xs">{entryReasonText(entry.errorCode)}</span>
          </li>
        ))}
      </ul>
      {pages.hasNextPage && (
        <Button
          className="self-center"
          loading={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          Load more
        </Button>
      )}
    </div>
  );
}

export function ImportPage() {
  const { importId } = useParams({ from: "/settings/imports/$importId" });
  const detail = useQuery(importQuery(importId));
  const actions = useImportActions(importId);
  const [tab, setTab] = useState<ImportEntryOutcome>("invalid");
  const [confirmingTrash, setConfirmingTrash] = useState(false);

  if (detail.isPending) return <Skeleton variant="row" count={4} />;
  if (detail.isError) {
    return (
      <EmptyState title="Import not found" description={errorMessage(detail.error)} icon="alert" />
    );
  }
  const summary = detail.data;
  const { results, fetch } = summary;
  const poll = importPollInterval(summary);
  const cancellable =
    summary.status === "reading" || summary.status === "ready" || summary.status === "running";
  const created = results?.created ?? 0;
  const progress = summary.status === "running" ? importProgress(summary) : undefined;
  const lines = results ? resultLines(results) : [];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <Link
          to="/settings/import"
          className="w-fit text-tertiary text-xs no-underline hover:underline"
        >
          Import
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 truncate text-primary text-xl">{summary.filename}</h1>
          {cancellable && (
            <Button loading={actions.cancel.isPending} onClick={() => actions.cancel.mutate()}>
              Cancel
            </Button>
          )}
          {(fetch?.failed ?? 0) > 0 && (
            <Button
              icon="refresh"
              loading={actions.retryFailed.isPending}
              onClick={() => actions.retryFailed.mutate()}
            >
              Retry failed fetches
            </Button>
          )}
          {created > 0 && (
            <Button variant="danger" icon="trash" onClick={() => setConfirmingTrash(true)}>
              Move imported items to the trash
            </Button>
          )}
        </div>
        <p
          className={summary.status === "failed" ? "text-danger text-sm" : "text-secondary text-sm"}
        >
          {importStatusLine(summary)} · {importFormatLabel(summary)} ·{" "}
          {formatDateTime(summary.createdAt)}
        </p>
      </header>

      {progress !== undefined && <ProgressBar value={progress} label="Import progress" />}
      {fetch && fetch.total > 0 && (
        <div className="flex flex-col gap-1.5">
          <p className="text-secondary text-sm">{fetchProgressText(fetch)}</p>
          <ProgressBar value={fetch.done / fetch.total} label="Fetching pages progress" />
        </div>
      )}
      {lines.length > 0 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-primary text-sm">
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}

      <Tabs
        label="Entries left out"
        value={tab}
        onValueChange={(value) => {
          const next = entryTabs.find((option) => option.value === value);
          if (next) setTab(next.value);
        }}
        tabs={entryTabs.map(({ value, label }) => ({
          value,
          label,
          ...(results && { count: results[value] }),
        }))}
      >
        <TabsPanel value={tab}>
          <EntryList id={importId} outcome={tab} poll={poll} />
        </TabsPanel>
      </Tabs>

      <ConfirmDialog
        open={confirmingTrash}
        onOpenChange={setConfirmingTrash}
        title={`Move ${created} imported ${created === 1 ? "item" : "items"} to the trash?`}
        description="Merged and restored items are not changed."
        confirmLabel="Move to the trash"
        onConfirm={() => actions.trashItems.mutateAsync(undefined)}
      />
    </div>
  );
}
