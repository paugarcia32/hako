import { ChangePasswordInput, maxPasswordLength, minPasswordLength } from "@hako/schemas";
import { Button, Checkbox, Dialog, Input, useToast } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { isInvalidPassword } from "../../lib/is-invalid-password.js";

type Props = { open: boolean; onOpenChange(open: boolean): void; onChanged(): Promise<void> };

export function ChangePasswordDialog({ open, onOpenChange, onChanged }: Props) {
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [currentError, setCurrentError] = useState<string>();
  const [newError, setNewError] = useState<string>();
  const [repeatError, setRepeatError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setCurrentPassword("");
      setNewPassword("");
      setRepeat("");
      setRevokeOtherSessions(true);
      setCurrentError(undefined);
      setNewError(undefined);
      setRepeatError(undefined);
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setCurrentError(undefined);
    setNewError(undefined);
    setRepeatError(undefined);
    setError(undefined);
    if (newPassword !== repeat) {
      setRepeatError("The passwords don't match");
      return;
    }
    const parsed = ChangePasswordInput.safeParse({
      currentPassword,
      newPassword,
      revokeOtherSessions,
    });
    if (!parsed.success) {
      setNewError(`Use ${minPasswordLength} to ${maxPasswordLength} characters`);
      return;
    }
    setBusy(true);
    try {
      await hako.account.changePassword(parsed.data);
      toast.show({
        message: revokeOtherSessions
          ? "Password changed. Other devices were signed out."
          : "Password changed",
        tone: "success",
      });
      handleOpenChange(false);
      await onChanged();
    } catch (err) {
      if (isInvalidPassword(err)) setCurrentError(errorMessage(err));
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} title="Change password">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          error={currentError}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          minLength={minPasswordLength}
          maxLength={maxPasswordLength}
          hint={`At least ${minPasswordLength} characters.`}
          value={newPassword}
          error={newError}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <Input
          label="Repeat new password"
          type="password"
          autoComplete="new-password"
          required
          value={repeat}
          error={repeatError}
          onChange={(e) => setRepeat(e.target.value)}
        />
        <Checkbox
          checked={revokeOtherSessions}
          onCheckedChange={setRevokeOtherSessions}
          label="Sign out other devices"
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Change password
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
