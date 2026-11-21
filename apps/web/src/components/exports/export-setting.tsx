import { Button, buttonClassName, ProgressBar, SettingsRow } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useOverlays } from "../../lib/app-context.js";
import { isExportBusy } from "../../lib/export-poll.js";
import {
  exportDetails,
  exportExpiryText,
  exportProgress,
  exportStatusLine,
} from "../../lib/export-text.js";
import { formatDateTime } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import { exportsQuery } from "../../queries/export-queries.js";
import { useExportActions } from "../../queries/use-export-actions.js";

export function ExportSetting() {
  const overlays = useOverlays();
  const exports = useQuery(exportsQuery);
  const { cancel } = useExportActions();
  const entries = exports.data?.exports ?? [];

  return (
    <>
      <SettingsRow
        label="Export"
        description="Download your library as HTML or CSV, or as a Hako archive with notes, page text and original files."
      >
        <Button size="sm" icon="download" onClick={() => overlays.openExport()}>
          Export…
        </Button>
      </SettingsRow>
      {entries.length > 0 && (
        <ul aria-label="Exports" className="flex flex-col gap-2 border-b py-3">
          {entries.map((entry) => {
            const progress = exportProgress(entry);
            return (
              <li key={entry.id} className="flex flex-col gap-1.5">
                <div className="flex items-baseline gap-3 text-sm">
                  <span className="min-w-0 truncate text-primary">{entry.filename}</span>
                  <span className="min-w-0 flex-1 truncate text-tertiary text-xs">
                    {[...exportDetails(entry), exportStatusLine(entry)].join(" · ")}
                  </span>
                  {entry.status === "done" && entry.expiresAt && (
                    <span className="shrink-0 text-tertiary text-xs">
                      {exportExpiryText(entry.expiresAt)}
                    </span>
                  )}
                  <span className="shrink-0 text-tertiary text-xs">
                    {formatDateTime(entry.createdAt)}
                  </span>
                  {entry.status === "done" && (
                    <a
                      href={hako.exports.fileUrl(entry.id)}
                      download={entry.filename}
                      className={buttonClassName("secondary", "sm")}
                    >
                      Download
                    </a>
                  )}
                  {isExportBusy(entry.status) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={cancel.isPending}
                      onClick={() => cancel.mutate(entry.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </div>
                {progress !== undefined && entry.status === "running" && (
                  <ProgressBar value={progress} label={`Export progress of ${entry.filename}`} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
