import * as SecureStore from "expo-secure-store";
import { StoredSession } from "../models/stored-session.js";

const key = "hako.session";

export async function loadSession(): Promise<StoredSession | undefined> {
  const raw = await SecureStore.getItemAsync(key);
  if (!raw) return undefined;
  const parsed = StoredSession.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : undefined;
}

export async function saveSession(session: StoredSession | undefined): Promise<void> {
  if (session) await SecureStore.setItemAsync(key, JSON.stringify(session));
  else await SecureStore.deleteItemAsync(key);
}
