import { Button, Dialog, Input } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { oidcReturnUrl } from "../../lib/oidc-return.js";

type Props = { name: string; open: boolean; onOpenChange(open: boolean): void };

export function LinkOidcDialog({ name, open, onOpenChange }: Props) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setCurrentPassword("");
      setError(undefined);
    }
    onOpenChange(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(undefined);
    setBusy(true);
    try {
      const returnTo = oidcReturnUrl(window.location.href);
      window.location.assign(await hako.account.oidcLinkUrl(currentPassword, returnTo));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} title={`Link ${name}`}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Current password"
          type="password"
          autoFocus
          autoComplete="current-password"
          required
          value={currentPassword}
          error={error}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
        <div className="flex justify-end gap-2">
          <Button onClick={() => handleOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy}>
            Continue
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
