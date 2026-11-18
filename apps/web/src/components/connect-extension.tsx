import { browserExtensionKey, type CreatedApiKey } from "@hako/schemas";
import { useState } from "react";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import { buttonClass, errorTextClass, secondaryButtonClass } from "./styles.js";

type Props = { onCreated: () => Promise<void> };
type CopyFieldProps = { label: string; value: string };

function CopyField({ label, value }: CopyFieldProps) {
  return (
    <div className="space-y-1">
      <p className="font-medium text-xs">{label}</p>
      <div className="flex gap-2">
        <code className="min-w-0 flex-1 break-all rounded bg-white px-2 py-1 text-xs dark:bg-stone-900">
          {value}
        </code>
        <button
          type="button"
          className={secondaryButtonClass}
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={() => void navigator.clipboard.writeText(value)}
        >
          Copy
        </button>
      </div>
    </div>
  );
}

export function ConnectExtension({ onCreated }: Props) {
  const [created, setCreated] = useState<CreatedApiKey>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleConnect() {
    setBusy(true);
    setError(undefined);
    try {
      setCreated(await hako.apiKeys.create(browserExtensionKey));
      await onCreated();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div>
        <h2 className="font-semibold">Browser extension</h2>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Save pages with one click. This creates a <em>reorganize</em> key to paste in the
          extension's settings.
        </p>
      </div>
      {!created && (
        <button type="button" disabled={busy} className={buttonClass} onClick={handleConnect}>
          Connect browser extension
        </button>
      )}
      {error && (
        <p role="alert" className={errorTextClass}>
          {error}
        </p>
      )}
      {created && (
        <div className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950">
          <p className="text-sm">
            Paste these in the extension's settings. The key will not be shown again.
          </p>
          <CopyField label="Server URL" value={window.location.origin} />
          <CopyField label="API key" value={created.key} />
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={() => setCreated(undefined)}
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
