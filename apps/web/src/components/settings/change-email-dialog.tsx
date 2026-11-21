import { ChangeEmailInput } from "@hako/schemas";
import { Button, Dialog, Input, useToast } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { isInvalidPassword } from "../../lib/is-invalid-password.js";

type Props = { open: boolean; onOpenChange(open: boolean): void; onChanged(): Promise<void> };

export function ChangeEmailDialog({ open, onOpenChange, onChanged }: Props) {
  const toast = useToast();
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setNewEmail("");
      setCurrentPassword("");
      setEmailError(undefined);
      setPasswordError(undefined);
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setEmailError(undefined);
    setPasswordError(undefined);
    setError(undefined);
    const parsed = ChangeEmailInput.safeParse({ newEmail, currentPassword });
    if (!parsed.success) {
      setEmailError("Enter a valid email address");
      return;
    }
    setBusy(true);
    try {
      await hako.account.changeEmail(parsed.data);
      await onChanged();
      toast.show({ message: "Email changed", tone: "success" });
      handleOpenChange(false);
    } catch (err) {
      if (isInvalidPassword(err)) setPasswordError(errorMessage(err));
      else setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} title="Change email">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="New email"
          type="email"
          autoComplete="email"
          required
          value={newEmail}
          error={emailError}
          onChange={(e) => setNewEmail(e.target.value)}
        />
        <Input
          label="Current password"
          type="password"
          autoComplete="current-password"
          required
          value={currentPassword}
          error={passwordError}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Change email
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
