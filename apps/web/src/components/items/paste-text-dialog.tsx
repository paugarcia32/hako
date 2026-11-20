import { maxPastedTextLength } from "@hako/schemas";
import { Button, Dialog, Textarea } from "@hako/ui";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  // The item already has text: pasting replaces it.
  replaces: boolean;
  onSave(markdown: string): Promise<unknown>;
};

function wordCount(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function PasteTextDialog({ open, onOpenChange, replaces, onSave }: Props) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (open) {
      setText("");
      setError(undefined);
    }
  }, [open]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    setBusy(true);
    setError(undefined);
    try {
      await onSave(text);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const words = wordCount(text);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={replaces ? "Replace the text" : "Paste the text"}
      description={
        replaces
          ? "This replaces the current text. You can undo it."
          : "Paste what the page says. Markdown works. A refetch won't replace it."
      }
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Textarea
          label="Text"
          autoFocus
          required
          rows={12}
          maxLength={maxPastedTextLength}
          value={text}
          error={error}
          hint={`${words} ${words === 1 ? "word" : "words"}`}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} disabled={!text.trim()}>
            Save text
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
