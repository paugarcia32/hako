import { Button, cx, Icon, IconButton, ProgressBar, TypeIcon, useRowFold } from "@hako/ui";
import { uploadProgress, uploadStatus, uploadType } from "../../lib/upload-labels.js";
import type { Upload } from "../../models/upload.js";

type Props = {
  upload: Upload;
  // Several files enter one after another, 120 ms apart.
  index: number;
  onRetry(): void;
  onDismiss(): void;
};

export function UploadRow({ upload, index, onRetry, onDismiss }: Props) {
  const row = useRowFold<HTMLLIElement>("entering");
  const name = upload.file.name;
  return (
    <li
      ref={row.ref}
      data-item-row
      data-flip-id={upload.id}
      style={{ transitionDelay: `calc(var(--duration-stagger) * ${6 * index})` }}
      className={cx(
        "relative flex items-center gap-3 rounded-md border border-transparent px-3 fold-motion",
        row.folded ? "h-0 min-h-0 overflow-hidden py-0 opacity-0" : "h-row-height",
      )}
    >
      <span className="grid size-4 shrink-0 place-items-center text-tertiary">
        <TypeIcon type={uploadType(upload.file)} />
      </span>
      <span className="min-w-0 flex-1 truncate font-mono text-mono-xs text-tertiary">{name}</span>
      {upload.error ? (
        <span className="flex shrink-0 items-center gap-2 text-danger text-xs">
          <Icon name="alert" size="nav" />
          {upload.error}
          <Button size="sm" variant="ghost" icon="refresh" onClick={onRetry}>
            Retry
          </Button>
          <IconButton icon="x" label={`Dismiss ${name}`} size="sm" onClick={onDismiss} />
        </span>
      ) : (
        <span className="shrink-0 text-tertiary text-xs tabular-nums">{uploadStatus(upload)}</span>
      )}
      {!upload.error && (
        <ProgressBar
          value={uploadProgress(upload)}
          label={`Uploading ${name}`}
          className={cx(
            "absolute inset-x-3 bottom-0 h-0.5 transition-opacity duration-base ease-out",
            upload.itemId && "opacity-0",
          )}
        />
      )}
    </li>
  );
}
