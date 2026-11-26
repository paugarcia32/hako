import type { ImportEntryOutcome, ImportSummary } from "@hako/schemas";
import { Button, Skeleton } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { importStartedText, importSteps } from "../../lib/import-history.js";
import { importTitle } from "../../lib/import-text.js";
import { importQuery } from "../../queries/import-queries.js";
import { useImportActions } from "../../queries/use-import-actions.js";
import { ImportCard, ImportCardHeader, OpenImportedItemsLink } from "./import-card.js";
import { ImportEntriesDialog } from "./import-entries-dialog.js";
import { ImportStepList } from "./import-step-list.js";

type Props = { summary: ImportSummary; highlighted: boolean };

export function ActiveImportCard({ summary, highlighted }: Props) {
  const detail = useQuery(importQuery(summary.id));
  const actions = useImportActions(summary.id);
  const [viewing, setViewing] = useState<ImportEntryOutcome>();
  const results = (detail.data ?? summary).results;

  return (
    <ImportCard id={summary.id} label="Import in progress" highlighted={highlighted}>
      <ImportCardHeader
        title={importTitle(summary)}
        filename={summary.filename}
        meta={importStartedText(summary)}
        actions={
          <>
            {/* TODO(pause-fetch): pause and resume the import's fetches. */}
            {summary.status === "running" && (
              <Button
                size="sm"
                variant="ghost"
                loading={actions.cancel.isPending}
                onClick={() => actions.cancel.mutate()}
              >
                Cancel import
              </Button>
            )}
            <OpenImportedItemsLink id={summary.id} />
          </>
        }
      />
      {detail.isPending && <Skeleton variant="text" lines={3} className="border-t p-4" />}
      {detail.isError && (
        <p role="alert" className="border-t p-4 text-danger text-sm">
          {errorMessage(detail.error)}
        </p>
      )}
      {detail.data && (
        <ImportStepList
          steps={importSteps(detail.data)}
          extras={{
            add: results && (
              <>
                {results.skipped > 0 && (
                  <>
                    {" · "}
                    <Button variant="link" size="sm" onClick={() => setViewing("skipped")}>
                      View duplicates
                    </Button>
                  </>
                )}
                {results.invalid > 0 && (
                  <>
                    {" · "}
                    <Button variant="link" size="sm" onClick={() => setViewing("invalid")}>
                      View invalid
                    </Button>
                  </>
                )}
              </>
            ),
          }}
        />
      )}
      {viewing && (
        <ImportEntriesDialog
          id={summary.id}
          initial={viewing}
          onClose={() => setViewing(undefined)}
        />
      )}
    </ImportCard>
  );
}
