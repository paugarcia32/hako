import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { inviteTokenOf } from "../../lib/invite-path.js";
import type { SessionState } from "../../models/session-state.js";
import type { SignedInSession } from "../../models/signed-in-session.js";
import { InvitePage } from "../../pages/invite-page.js";
import { LoginPage } from "../../pages/login-page.js";
import { SetupPage } from "../../pages/setup-page.js";
import { CenteredCard } from "./centered-card.js";

type Props = { children(session: SignedInSession): ReactNode };

async function loadSessionState(signal: AbortSignal): Promise<SessionState> {
  const { needsSetup, signupOpen, oidcName } = await hako.auth.setupStatus(signal);
  if (needsSetup) return { kind: "needsSetup" };
  const session = await hako.auth.session(signal);
  return session
    ? {
        kind: "signedIn",
        email: session.user.email,
        isAdmin: session.user.role === "admin",
        oidcName,
      }
    : { kind: "signedOut", signupOpen, oidcName };
}

export function RequireSession({ children }: Props) {
  const [state, setState] = useState<SessionState>({ kind: "loading" });
  const inviteToken = useLocation({ select: (location) => inviteTokenOf(location.pathname) });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => {
    const controller = new AbortController();
    loadSessionState(controller.signal)
      .then(setState)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) setState({ kind: "error", message: errorMessage(err) });
      });
    return () => controller.abort();
  }, []);

  const signedOut = state.kind === "signedOut";
  // The next person to sign in on this page must not see the last one's library.
  useEffect(() => {
    if (signedOut) queryClient.clear();
  }, [signedOut, queryClient]);

  const refresh = useCallback(async () => {
    setState(await loadSessionState(new AbortController().signal));
  }, []);
  // The role comes with the session, so signing in reads it again.
  const signedIn = useCallback(() => void refresh(), [refresh]);
  const handleSignOut = useCallback(async () => {
    await hako.auth.signOut();
    setState(await loadSessionState(new AbortController().signal));
  }, []);
  const joined = useCallback(() => {
    void navigate({ to: "/" }).then(refresh);
  }, [navigate, refresh]);

  switch (state.kind) {
    case "loading":
      return <CenteredCard title="Hako" subtitle="Connecting to the server…" />;
    case "error":
      return <CenteredCard title="Hako" subtitle={`Cannot reach the server: ${state.message}`} />;
    case "needsSetup":
      return <SetupPage onDone={signedIn} />;
    case "signedOut":
      if (inviteToken) return <InvitePage token={inviteToken} onDone={joined} />;
      return (
        <LoginPage signupOpen={state.signupOpen} oidcName={state.oidcName} onDone={signedIn} />
      );
    case "signedIn":
      return children({
        email: state.email,
        isAdmin: state.isAdmin,
        oidcName: state.oidcName,
        signOut: handleSignOut,
        refresh,
      });
  }
}
