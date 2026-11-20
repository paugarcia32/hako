import { Button, cx, Dialog, Icon, Input } from "@hako/ui";
import {
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { errorMessage } from "../../lib/error-message.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onSave(image: Blob | { url: string }): Promise<unknown>;
};

function imageFile(files: FileList | undefined | null): File | undefined {
  return [...(files ?? [])].find((file) => file.type.startsWith("image/"));
}

export function ChangeImageDialog({ open, onOpenChange, onSave }: Props) {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFile(undefined);
      setUrl("");
      setError(undefined);
    }
  }, [open]);

  function pick(next: File | undefined) {
    if (!next) return;
    setFile(next);
    setUrl("");
    setError(undefined);
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    pick(imageFile(event.dataTransfer.files));
  }

  // Pasting an image picks it; pasting text in the URL field stays ordinary typing.
  function handlePaste(event: ClipboardEvent) {
    const pasted = imageFile(event.clipboardData.files);
    if (!pasted) return;
    event.preventDefault();
    pick(pasted);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const image = file ?? (url.trim() ? { url: url.trim() } : undefined);
    if (!image) return;
    setBusy(true);
    setError(undefined);
    try {
      await onSave(image);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Change image"
      description="Upload or paste an image, or use one from the web. A refetch won't replace it."
    >
      <form onSubmit={handleSubmit} onPaste={handlePaste} className="flex flex-col gap-4">
        <input
          ref={input}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => pick(imageFile(e.target.files))}
        />
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cx(
            "flex flex-col items-center gap-2 rounded-lg border border-strong border-dashed px-4 py-8 text-secondary text-sm transition-colors duration-fast ease-out hover:bg-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring",
            dragging && "border-strong bg-hover",
          )}
        >
          <Icon name="upload" size="card" className="text-tertiary" />
          {file ? (
            <span className="max-w-full truncate text-primary">{file.name || "Pasted image"}</span>
          ) : (
            <span>Drop an image here, choose a file or paste one</span>
          )}
          <span className="text-tertiary text-xs">JPEG, PNG, WebP, GIF or AVIF, up to 10 MB</span>
        </button>
        <Input
          label="Or an image URL"
          type="url"
          mono
          placeholder="https://"
          value={url}
          disabled={file !== undefined}
          onChange={(e) => setUrl(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} disabled={!file && !url.trim()}>
            Save image
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
