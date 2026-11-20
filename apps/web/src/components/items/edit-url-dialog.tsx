import { ItemExistsDetails } from "@hako/schemas";
import { HakoApiError } from "@hako/sdk";
import { Button, Dialog, Input } from "@hako/ui";
import { Link } from "@tanstack/react-router";
import { type FormEvent, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  url: string;
  onSave(url: string): Promise<unknown>;
};

export function EditUrlDialog({ open, onOpenChange, url, onSave }: Props) {
  const [value, setValue] = useState(url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [existing, setExisting] = useState<ItemExistsDetails>();

  useEffect(() => {
    if (open) {
      setValue(url);
      setError(undefined);
      setExisting(undefined);
    }
  }, [open, url]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || trimmed === url) {
      onOpenChange(false);
      return;
    }
    setBusy(true);
    setError(undefined);
    setExisting(undefined);
    try {
      await onSave(trimmed);
      onOpenChange(false);
    } catch (err) {
      const details =
        err instanceof HakoApiError && err.code === "item_exists"
          ? ItemExistsDetails.safeParse(err.details)
          : undefined;
      if (details?.success) setExisting(details.data);
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const openIt = existing && (
    <Link
      {...(existing.inTrash
        ? { to: "/trash/items/$itemId", params: { itemId: existing.id } }
        : { to: "/items/$itemId", params: { itemId: existing.id }, search: {} })}
      onClick={() => onOpenChange(false)}
      className="text-accent underline-offset-2 hover:underline"
    >
      Open it
    </Link>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit URL"
      description="Hako fetches the page again from the new address. What you edited stays."
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="URL"
          required
          autoFocus
          mono
          value={value}
          error={
            existing ? (
              <>
                {existing.inTrash ? "This URL is in the trash." : "This URL is already saved."}{" "}
                {openIt}
              </>
            ) : (
              error
            )
          }
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            Save URL
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
