import { minPasswordLength } from "@hako/schemas";
import { Button, Dialog, Input } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import type { UserDialogProps } from "../../models/user-dialog-props.js";

export function ResetUserPasswordDialog({ user, onDone }: UserDialogProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function close(changed: boolean) {
    setPassword("");
    setError(undefined);
    onDone(changed);
  }

  async function handleReset(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true);
    setError(undefined);
    try {
      await hako.admin.users.resetPassword(user.id, { password });
      close(true);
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
        if (!open) close(false);
      }}
      title={`Reset the password of ${user?.name ?? ""}`}
      description="Every session of theirs is signed out. Their API keys keep working."
    >
      <form onSubmit={handleReset} className="flex flex-col gap-4">
        <Input
          label="New password"
          type="password"
          required
          minLength={minPasswordLength}
          autoComplete="new-password"
          hint={`At least ${minPasswordLength} characters`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={() => close(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Reset password
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
