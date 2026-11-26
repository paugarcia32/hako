import type { ImportSummary } from "@hako/schemas";
import { Button, Icon } from "@hako/ui";
import { useState } from "react";
import { formatItemCount } from "../../lib/format.js";
import { importFinishedText, importStats } from "../../lib/import-history.js";
import { importTitle } from "../../lib/import-text.js";
import { useImportActions } from "../../queries/use-import-actions.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";
import { ImportCard, ImportCardHeader, OpenImportedItemsLink } from "./import-card.js";
import { ImportFailedItems } from "./import-failed-items.js";

type Props = { summary: ImportSummary; highlighted: boolean };

export function FinishedImportCard({ summary, highlighted }: Props) {
  const actions = useImportActions(summary.id);
  const [confirming, setConfirming] = useState(false);
  const created = summary.results?.created ?? 0;
  const added = `the ${formatItemCount(created)} this import added to the trash.`;

  return (
    <ImportCard id={summary.id} label="Finished import" highlighted={highlighted}>
      <ImportCardHeader
        title={
          <>
            {importTitle(summary)}
            <span className="inline-flex items-center gap-1 text-success text-xs">
              <Icon name="check" size="nav" />
              Finished
            </span>
          </>
        }
        filename={summary.filename}
        meta={importFinishedText(summary)}
        actions={<OpenImportedItemsLink id={summary.id} />}
      />
      <dl className="grid grid-cols-2 gap-4 border-t p-4 @lg:grid-cols-4">
        {importStats(summary).map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse gap-0.5">
            <dt className="text-tertiary text-xs">{stat.label}</dt>
            <dd className={stat.danger ? "text-base-medium text-danger" : "text-base-medium"}>
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>
      {(summary.fetch?.failed ?? 0) > 0 && <ImportFailedItems summary={summary} />}
      {created > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
          <span className="text-tertiary text-xs">Undo moves {added}</span>
          <Button variant="danger" size="sm" onClick={() => setConfirming(true)}>
            Undo import…
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Undo this import?"
        description={`This moves ${added}`}
        confirmLabel="Move to the trash"
        onConfirm={() => actions.trashItems.mutateAsync(undefined)}
      />
    </ImportCard>
  );
}
