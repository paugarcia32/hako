import { Button, cx, Icon, IconButton, ProgressBar, TypeIcon } from "@hako/ui";
import { uploadProgress, uploadStatus, uploadType } from "../../lib/upload-labels.js";
import type { Upload } from "../../models/upload.js";
import { DitherPreview } from "./dither-preview.js";

type Props = {
  upload: Upload;
  onRetry(): void;
  onDismiss(): void;
};

export function UploadCard({ upload, onRetry, onDismiss }: Props) {
  const name = upload.file.name;
  const progress = uploadProgress(upload);
  return (
    <li
      data-flip-id={upload.id}
      className="relative mb-4 animate-rise break-inside-avoid overflow-hidden rounded-lg border bg-surface"
    >
      {upload.previewUrl && (
        <DitherPreview src={upload.previewUrl} progress={progress} done={progress >= 1} />
      )}
      <div className="flex flex-col gap-2 p-4">
        <TypeIcon type={uploadType(upload.file)} showLabel />
        <p className="truncate font-mono text-mono-xs text-tertiary">{name}</p>
        {upload.error ? (
          <div className="flex items-center gap-2 text-danger text-xs">
            <Icon name="alert" size="nav" />
            <span className="min-w-0 flex-1">{upload.error}</span>
            <Button size="sm" variant="ghost" icon="refresh" onClick={onRetry}>
              Retry
            </Button>
            <IconButton icon="x" label={`Dismiss ${name}`} size="sm" onClick={onDismiss} />
          </div>
        ) : (
          <p className="text-tertiary text-xs tabular-nums">{uploadStatus(upload)}</p>
        )}
      </div>
      {!upload.error && (
        <ProgressBar
          value={progress}
          label={`Uploading ${name}`}
          className={cx(
            "h-0.5 rounded-none transition-opacity duration-base ease-out",
            upload.itemId && "opacity-0",
          )}
        />
      )}
    </li>
  );
}
