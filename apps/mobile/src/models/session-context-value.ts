import type { HakoClient } from "@hako/sdk";
import type { SessionStatus } from "./session-status.js";

export type SessionContextValue = {
  status: SessionStatus;
  serverUrl: string | undefined;
  client: HakoClient | undefined;
  // A client for a server the person hasn't signed in to yet, to read its sign-in options.
  clientFor: (serverUrl: string) => HakoClient;
  signInWithPassword: (serverUrl: string, email: string, password: string) => Promise<void>;
  // Resolves false when the person closes the browser before signing in.
  signInWithOidc: (serverUrl: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  // Builds an image source that carries the session cookie.
  authorizedSource: (uri: string) => { uri: string; headers: Record<string, string> };
};
