import { createHakoClient, type HakoClient } from "@hako/sdk";
import { storage } from "wxt/utils/storage";
import type { ConnectionSettings } from "../models/connection-settings.js";

// `local`, not `sync`: the API key must not spread to the user's other devices.
const connectionItem = storage.defineItem<ConnectionSettings>("local:connection");

export function loadConnection(): Promise<ConnectionSettings | undefined> {
  return connectionItem.getValue().then((value) => value ?? undefined);
}

export function saveConnection(settings: ConnectionSettings): Promise<void> {
  return connectionItem.setValue(settings);
}

export function clientFor(settings: ConnectionSettings): HakoClient {
  return createHakoClient({
    baseUrl: settings.serverUrl,
    auth: { kind: "bearer", apiKey: settings.apiKey },
  });
}
