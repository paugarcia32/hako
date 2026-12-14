import { createContext, useContext } from "react";
import type { SessionContextValue } from "../models/session-context-value.js";

export const SessionContext = createContext<SessionContextValue | undefined>(undefined);

export function useSession(): SessionContextValue {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession needs a SessionProvider");
  return session;
}

// For screens behind sign-in: the root layout only shows them with a client.
export function useHako() {
  const { client } = useSession();
  if (!client) throw new Error("useHako is only for signed-in screens");
  return client;
}
