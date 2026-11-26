import { browserExtensionKey, type CreatedApiKey } from "@hako/schemas";
import { Button, SettingsRow } from "@hako/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { invalidateApiKeys } from "../../queries/api-key-queries.js";
import { CopyField } from "./copy-field.js";

export function ConnectExtension() {
  const queryClient = useQueryClient();
  const [created, setCreated] = useState<CreatedApiKey>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleConnect() {
    setBusy(true);
    setError(undefined);
    try {
      setCreated(await hako.apiKeys.create(browserExtensionKey));
      await invalidateApiKeys(queryClient);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <SettingsRow
        label="Browser extension"
        description={
          <>
            Save pages with one click. This creates a <em>reorganize</em> key to paste in the
            extension's settings.
          </>
        }
      >
        {!created && (
          <Button loading={busy} onClick={handleConnect}>
            Connect extension
          </Button>
        )}
      </SettingsRow>
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      {created && (
        <div className="flex flex-col gap-3 rounded-lg border bg-surface p-4">
          <p className="text-secondary text-sm">
            Paste these in the extension's settings. The key will not be shown again.
          </p>
          <CopyField label="Server URL" value={window.location.origin} />
          <CopyField label="API key" value={created.key} />
          <div>
            <Button onClick={() => setCreated(undefined)}>Done</Button>
          </div>
        </div>
      )}
    </div>
  );
}
