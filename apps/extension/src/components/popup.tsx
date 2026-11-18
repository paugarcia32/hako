import { useEffect, useMemo, useRef, useState } from "react";
import { browser } from "wxt/browser";
import { clientFor, loadConnection } from "../lib/connection-store.js";
import { saveUrl } from "../lib/save-url.js";
import type { ConnectionSettings } from "../models/connection-settings.js";
import type { PopupState } from "../models/popup-state.js";
import { MessageView } from "./message-view.js";
import { SavedView } from "./saved-view.js";

export function Popup() {
  const [state, setState] = useState<PopupState>({ kind: "saving" });
  const [settings, setSettings] = useState<ConnectionSettings>();
  const [tabFaviconUrl, setTabFaviconUrl] = useState<string>();
  const started = useRef(false);
  const client = useMemo(() => settings && clientFor(settings), [settings]);

  useEffect(() => {
    // Opening the popup saves the page: never run it twice.
    if (started.current) return;
    started.current = true;
    (async () => {
      const connection = await loadConnection();
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      setSettings(connection);
      setTabFaviconUrl(tab?.favIconUrl);
      setState(await saveUrl(connection && clientFor(connection), tab?.url));
    })();
  }, []);

  switch (state.kind) {
    case "saving":
      return <p className="text-sm">Saving…</p>;
    case "notConfigured":
      return (
        <MessageView
          title="Connect to your Hako server"
          detail="Add your server URL and an API key in the extension settings."
          showOptions
        />
      );
    case "restricted":
      return (
        <MessageView
          title="This page can't be saved"
          detail="Only web pages (http and https) can be saved, not browser or extension store pages."
        />
      );
    case "error":
      return (
        <MessageView
          title="Couldn't save this page"
          detail={state.error.message}
          showOptions={state.error.kind !== "other"}
        />
      );
    case "saved":
      if (!settings || !client) return null;
      return (
        <SavedView
          client={client}
          serverUrl={settings.serverUrl}
          created={state.created}
          initialItem={state.item}
          tabFaviconUrl={tabFaviconUrl}
        />
      );
  }
}
