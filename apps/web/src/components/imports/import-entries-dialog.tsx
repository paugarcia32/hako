import type { ImportEntryOutcome } from "@hako/schemas";
import { Button, Dialog, Skeleton, Tabs, TabsPanel } from "@hako/ui";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { entryReasonText } from "../../lib/import-text.js";
import { importEntriesQuery } from "../../queries/import-queries.js";

type Props = { id: string; initial: ImportEntryOutcome; onClose(): void };
type ListProps = { id: string; outcome: ImportEntryOutcome };

const entryTabs: { value: ImportEntryOutcome; label: string }[] = [
  { value: "skipped", label: "Skipped" },
  { value: "invalid", label: "Invalid" },
  { value: "failed", label: "Failed" },
];

const emptyTexts: Record<string, string> = {
  invalid: "No invalid entries.",
  failed: "No entries failed.",
  skipped: "No entries were skipped.",
};

function EntryList({ id, outcome }: ListProps) {
  const pages = useInfiniteQuery(importEntriesQuery(id, outcome, false));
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
      <ul className="flex max-h-96 flex-col divide-y overflow-y-auto">
        {entries.map((entry) => (
          <li key={entry.id} className="flex min-w-0 flex-col gap-0.5 py-2">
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

export function ImportEntriesDialog({ id, initial, onClose }: Props) {
  const [tab, setTab] = useState<ImportEntryOutcome>(initial);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Entries left out"
      description="What the import didn't add, and why."
      className="max-w-xl"
    >
      <Tabs
        label="Entries left out"
        value={tab}
        onValueChange={(value) => {
          const next = entryTabs.find((option) => option.value === value);
          if (next) setTab(next.value);
        }}
        tabs={entryTabs}
      >
        <TabsPanel value={tab}>
          <EntryList id={id} outcome={tab} />
        </TabsPanel>
      </Tabs>
    </Dialog>
  );
}
