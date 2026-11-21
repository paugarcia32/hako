import { Button, Dialog, Input } from "@hako/ui";
import { type ClipboardEvent, type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { FileDropZone } from "../files/file-drop-zone.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  onSave(image: Blob | { url: string }): Promise<unknown>;
};

const isImage = (file: File) => file.type.startsWith("image/");

export function ChangeImageDialog({ open, onOpenChange, onSave }: Props) {
  const [file, setFile] = useState<File>();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (open) {
      setFile(undefined);
      setUrl("");
      setError(undefined);
    }
  }, [open]);

  function pick(next: File) {
    setFile(next);
    setUrl("");
    setError(undefined);
  }

  // Pasting an image picks it; pasting text in the URL field stays ordinary typing.
  function handlePaste(event: ClipboardEvent) {
    const pasted = [...event.clipboardData.files].find(isImage);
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
        <FileDropZone
          accept="image/*"
          accepts={isImage}
          chosen={file}
          prompt="Drop an image here, choose a file or paste one"
          hint="JPEG, PNG, WebP, GIF or AVIF"
          onFile={pick}
        />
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
