import { Button, Dialog, Input } from "@hako/ui";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
  label: string;
  initialName?: string;
  submitLabel: string;
  onSubmit(name: string): Promise<unknown>;
};

export function NameDialog({
  open,
  onOpenChange,
  title,
  label,
  initialName = "",
  submitLabel,
  onSubmit,
}: Props) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (open) {
      setName(initialName);
      setError(undefined);
    }
  }, [open, initialName]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed === initialName) {
      onOpenChange(false);
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await onSubmit(trimmed);
      onOpenChange(false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label={label}
          required
          autoFocus
          value={name}
          error={error}
          onChange={(e) => setName(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
