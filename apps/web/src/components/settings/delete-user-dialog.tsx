import { Button, Dialog } from "@hako/ui";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { formatItemCount } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import type { UserDialogProps } from "../../models/user-dialog-props.js";

export function DeleteUserDialog({ user, onDone }: UserDialogProps) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!user) return;
    setBusy(true);
    setError(undefined);
    try {
      await hako.admin.users.delete(user.id);
      onDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={user !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          setError(undefined);
          onDone(false);
        }
      }}
      title={`Delete ${user?.name ?? ""}?`}
      description={`They are signed out now, and their library (${formatItemCount(user?.itemCount ?? 0)}, with notes, files and API keys) is deleted for good. This can't be undone.`}
      actions={
        <>
          <Button onClick={() => onDone(false)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => void handleDelete()}>
            Delete user
          </Button>
        </>
      }
    >
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </Dialog>
  );
}
