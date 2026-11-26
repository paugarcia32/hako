import type { ImportSummary } from "@hako/schemas";
import { Button, Spinner } from "@hako/ui";
import { formatDateTime } from "../../lib/format.js";
import { importStatusLine, importTitle } from "../../lib/import-text.js";
import { useImportActions } from "../../queries/use-import-actions.js";
import { ImportCard, ImportCardHeader } from "./import-card.js";

type Props = { summary: ImportSummary; highlighted: boolean };

// An import that is being read, waits for its start, failed or was cancelled.
export function OtherImportCard({ summary, highlighted }: Props) {
  const actions = useImportActions(summary.id);
  const waiting = summary.status === "reading" || summary.status === "ready";
  const failed = summary.status === "failed";

  return (
    <ImportCard id={summary.id} label="Import" highlighted={highlighted}>
      <ImportCardHeader
        title={importTitle(summary)}
        filename={summary.filename}
        meta={formatDateTime(summary.createdAt)}
        actions={
          waiting && (
            <Button
              size="sm"
              variant="ghost"
              loading={actions.cancel.isPending}
              onClick={() => actions.cancel.mutate()}
            >
              Cancel
            </Button>
          )
        }
      />
      <div className="flex items-center gap-2 border-t px-4 py-3">
        {summary.status === "reading" && <Spinner label="Reading" className="text-tertiary" />}
        <p
          role={failed ? "alert" : undefined}
          className={failed ? "text-danger text-sm" : "text-secondary text-sm"}
        >
          {importStatusLine(summary)}
        </p>
      </div>
    </ImportCard>
  );
}
