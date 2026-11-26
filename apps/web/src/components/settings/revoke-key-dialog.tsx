import type { ApiKeySummary } from "@hako/schemas";
import { Button, Dialog } from "@hako/ui";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";

type Props = { apiKey: ApiKeySummary | undefined; onDone(revoked: boolean): void };

export function RevokeKeyDialog({ apiKey, onDone }: Props) {
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleRevoke() {
    if (!apiKey) return;
    setBusy(true);
    setError(undefined);
    try {
      await hako.apiKeys.revoke(apiKey.id);
      onDone(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={apiKey !== undefined}
      onOpenChange={(open) => {
        if (!open) {
          setError(undefined);
          onDone(false);
        }
      }}
      title={`Revoke "${apiKey?.name ?? ""}"?`}
      description="The key stops working now and moves to Revoked. Anything using it loses access."
      actions={
        <>
          <Button onClick={() => onDone(false)}>Cancel</Button>
          <Button variant="danger" loading={busy} onClick={() => void handleRevoke()}>
            Revoke key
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
