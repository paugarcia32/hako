import { type FormEvent, useEffect, useState } from "react";
import { browser } from "wxt/browser";
import { clientFor, loadConnection, saveConnection } from "../lib/connection-store.js";
import { describeError } from "../lib/describe-error.js";
import { hostPermissionPattern, parseServerUrl } from "../lib/server-url.js";
import type { ConnectionSettings } from "../models/connection-settings.js";
import type { ConnectionStatus } from "../models/connection-status.js";
import { ShortcutSetting } from "./shortcut-setting.js";
import {
  buttonClass,
  errorTextClass,
  inputClass,
  mutedTextClass,
  secondaryButtonClass,
} from "./styles.js";

const levelNotes = {
  read: "This key can't save pages. Create an add or reorganize key in Hako's settings.",
  add: "Pages can be saved; project, tags and status can't be changed from the popup.",
  reorganize: "Pages can be saved and organized from the popup.",
} as const;

async function testConnection(settings: ConnectionSettings): Promise<ConnectionStatus> {
  const client = clientFor(settings);
  try {
    const { version } = await client.health();
    const me = await client.me();
    return { kind: "connected", version, level: me.kind === "apiKey" ? me.level : "reorganize" };
  } catch (err) {
    return { kind: "error", message: describeError(err).message };
  }
}

export function Options() {
  const [serverUrl, setServerUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [saved, setSaved] = useState<ConnectionSettings>();
  const [status, setStatus] = useState<ConnectionStatus>({ kind: "idle" });

  useEffect(() => {
    void loadConnection().then((connection) => {
      if (!connection) return;
      setSaved(connection);
      setServerUrl(connection.serverUrl);
      setApiKey(connection.apiKey);
    });
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const url = parseServerUrl(serverUrl);
    if (!url) {
      setStatus({
        kind: "error",
        message: "Enter the server's address, like https://hako.example.com",
      });
      return;
    }
    // Firefox only allows the permission prompt directly inside the click, before any await.
    const granted = browser.permissions.request({ origins: [hostPermissionPattern(url)] });
    setStatus({ kind: "testing" });
    if (!(await granted)) {
      setStatus({ kind: "error", message: "Hako needs permission to reach that server." });
      return;
    }
    const settings = { serverUrl: url, apiKey: apiKey.trim() };
    await saveConnection(settings);
    setSaved(settings);
    setServerUrl(url);
    setStatus(await testConnection(settings));
  }

  async function handleTest() {
    if (!saved) return;
    setStatus({ kind: "testing" });
    setStatus(await testConnection(saved));
  }

  return (
    <main className="mx-auto max-w-lg space-y-6 p-6">
      <div>
        <h1 className="font-semibold text-xl">Connect to Hako</h1>
        <p className={`mt-1 ${mutedTextClass}`}>
          In Hako, open Settings and choose <em>Connect browser extension</em>, then paste the
          server URL and key here.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block space-y-1">
          <span className="font-medium text-sm">Server URL</span>
          <input
            className={inputClass}
            type="url"
            required
            placeholder="https://hako.example.com"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
          />
        </label>
        <label className="block space-y-1">
          <span className="font-medium text-sm">API key</span>
          <input
            className={inputClass}
            type="password"
            required
            autoComplete="off"
            placeholder="hako_…"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </label>
        <div className="flex gap-2">
          <button type="submit" className={buttonClass} disabled={status.kind === "testing"}>
            Save
          </button>
          <button
            type="button"
            className={secondaryButtonClass}
            disabled={!saved || status.kind === "testing"}
            onClick={handleTest}
          >
            Test connection
          </button>
        </div>
      </form>

      {status.kind === "testing" && <p className={mutedTextClass}>Connecting…</p>}
      {status.kind === "error" && (
        <p role="alert" className={errorTextClass}>
          {status.message}
        </p>
      )}
      {status.kind === "connected" && (
        <div className="space-y-1 rounded-md border border-green-300 bg-green-50 p-4 text-sm dark:border-green-800 dark:bg-green-950">
          <p className="font-medium">
            Connected to Hako {status.version} with a <em>{status.level}</em> key.
          </p>
          <p>{levelNotes[status.level]}</p>
        </div>
      )}

      <ShortcutSetting />
    </main>
  );
}
