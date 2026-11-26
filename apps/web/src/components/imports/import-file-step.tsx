import { Button, Icon, ProgressBar, Spinner } from "@hako/ui";
import { errorMessage } from "../../lib/error-message.js";
import { importSourceOf } from "../../lib/import-sources.js";
import { importFileLine } from "../../lib/import-step-text.js";
import {
  droppedText,
  importFailureText,
  importProgress,
  importStatusLine,
} from "../../lib/import-text.js";
import type { ImportFlow } from "../../models/import-flow.js";
import { FileDropZone } from "../files/file-drop-zone.js";

type Props = { flow: ImportFlow };

const dropHintSuffix = "You can also drop a file anywhere on this page.";

export function ImportFileStep({ flow }: Props) {
  const source = importSourceOf(flow.sourceId);
  const detail = flow.detail.data;

  return (
    <div className="flex flex-col gap-3">
      {detail?.status === "failed" && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-strong p-3 pl-4">
          <Icon name="alert" size="card" className="shrink-0 text-danger" />
          <p role="alert" className="min-w-0 flex-1 text-danger text-sm">
            {importFailureText(detail.errorCode)}
          </p>
          <Button onClick={flow.discard}>Choose another file</Button>
        </div>
      )}
      {detail?.status !== "failed" && flow.reading && (
        <div aria-busy className="flex flex-col gap-2 rounded-lg border border-strong p-3 pl-4">
          <div className="flex flex-wrap items-center gap-3">
            <Spinner size="card" label="Reading" className="text-tertiary" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate font-mono text-mono-xs text-primary">
                {flow.file?.name ?? detail?.filename ?? "Uploading…"}
              </span>
              <span className="text-tertiary text-xs">
                {detail ? importStatusLine(detail) : "Reading file…"}
              </span>
            </div>
            <Button variant="ghost" onClick={flow.discard}>
              Cancel
            </Button>
          </div>
          {detail && importProgress(detail) !== undefined && (
            <ProgressBar value={importProgress(detail) ?? 0} label="Reading progress" />
          )}
        </div>
      )}
      {detail?.status === "ready" && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-strong p-3 pl-4">
          <Icon name="file" size="card" className="shrink-0 text-tertiary" />
          <div className="flex min-w-0 flex-1 basis-70 flex-col gap-0.5">
            <span className="truncate font-mono text-mono-xs text-primary">{detail.filename}</span>
            <span className="text-tertiary text-xs">{importFileLine(detail, flow.file?.size)}</span>
          </div>
          <Button onClick={flow.discard}>Choose another file</Button>
        </div>
      )}
      {detail?.status === "ready" && droppedText(detail.dropped) && (
        <p className="text-tertiary text-xs">
          <span className="text-secondary">Not kept: </span>
          {droppedText(detail.dropped)}
        </p>
      )}
      {((!flow.importId && !flow.upload.isPending) || detail?.status === "cancelled") && (
        <FileDropZone
          accept={source.accept}
          accepts={() => true}
          prompt="Drop a file here, or choose one"
          hint={source.hint}
          onFile={flow.pickFile}
        />
      )}
      {flow.upload.isError && (
        <p role="alert" className="text-danger text-sm">
          {errorMessage(flow.upload.error)}
        </p>
      )}
      <p className="text-tertiary text-xs">{dropHintSuffix}</p>
    </div>
  );
}
