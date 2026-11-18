import { type AccessLevel, accessLevels, type CreatedApiKey } from "@hako/schemas";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { ConnectExtension } from "../components/connect-extension.js";
import { buttonClass, inputClass, secondaryButtonClass } from "../components/styles.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { ApiKeysState } from "../models/api-keys-state.js";

const levelDescriptions: Record<AccessLevel, string> = {
  read: "Read only",
  add: "Read and add",
  reorganize: "Read, add and reorganize",
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function SettingsPage() {
  const [state, setState] = useState<ApiKeysState>({ kind: "loading" });
  const [name, setName] = useState("");
  const [level, setLevel] = useState<AccessLevel>("read");
  const [created, setCreated] = useState<CreatedApiKey>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async (signal?: AbortSignal) => {
    try {
      setState({ kind: "ready", keys: await hako.apiKeys.list(signal) });
    } catch (err) {
      if (!signal?.aborted) setState({ kind: "error", message: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      setCreated(await hako.apiKeys.create({ name, level }));
      setName("");
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string, keyName: string) {
    if (!window.confirm(`Revoke "${keyName}"? Anything using it will stop working.`)) return;
    setError(undefined);
    try {
      await hako.apiKeys.revoke(id);
      if (created?.id === id) setCreated(undefined);
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-semibold text-xl">API keys</h1>
        <p className="mt-1 text-sm text-stone-500 dark:text-stone-400">
          Let clients and agents use Hako. Each key has a level: <em>reorganize</em> includes{" "}
          <em>add</em>, which includes <em>read</em>.
        </p>
      </div>

      <form onSubmit={handleCreate} className="flex flex-col gap-2 sm:flex-row">
        <input
          className={inputClass}
          placeholder="Key name, e.g. laptop CLI"
          aria-label="Key name"
          required
          maxLength={32}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <select
          className={`${inputClass} sm:w-56`}
          aria-label="Level"
          value={level}
          onChange={(e) => setLevel(accessLevels.find((l) => l === e.target.value) ?? "read")}
        >
          {accessLevels.map((l) => (
            <option key={l} value={l}>
              {levelDescriptions[l]}
            </option>
          ))}
        </select>
        <button type="submit" disabled={busy} className={`${buttonClass} shrink-0`}>
          Create key
        </button>
      </form>

      {error && (
        <p role="alert" className="text-red-600 text-sm dark:text-red-400">
          {error}
        </p>
      )}

      {created && (
        <div className="space-y-2 rounded-md border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950">
          <p className="text-sm">
            Copy the key for <strong>{created.name}</strong> now. It will not be shown again.
          </p>
          <div className="flex gap-2">
            <code className="min-w-0 flex-1 break-all rounded bg-white px-2 py-1 text-xs dark:bg-stone-900">
              {created.key}
            </code>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => void navigator.clipboard.writeText(created.key)}
            >
              Copy
            </button>
            <button
              type="button"
              className={secondaryButtonClass}
              onClick={() => setCreated(undefined)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {state.kind === "loading" && <p className="text-sm text-stone-500">Loading keys…</p>}
      {state.kind === "error" && (
        <p className="text-red-600 text-sm dark:text-red-400">{state.message}</p>
      )}
      {state.kind === "ready" && state.keys.length === 0 && (
        <p className="text-sm text-stone-500 dark:text-stone-400">No API keys yet.</p>
      )}
      {state.kind === "ready" && state.keys.length > 0 && (
        <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {state.keys.map((key) => (
            <li key={key.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-sm">{key.name}</p>
                <p className="text-stone-500 text-xs dark:text-stone-400">
                  {levelDescriptions[key.level]}
                  {key.start && ` · ${key.start}…`} · created{" "}
                  {dateFormat.format(new Date(key.createdAt))}
                  {key.lastUsedAt && ` · last used ${dateFormat.format(new Date(key.lastUsedAt))}`}
                </p>
              </div>
              <button
                type="button"
                className={secondaryButtonClass}
                onClick={() => handleRevoke(key.id, key.name)}
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="border-stone-200 border-t pt-6 dark:border-stone-800">
        <ConnectExtension onCreated={() => reload()} />
      </div>
    </section>
  );
}
