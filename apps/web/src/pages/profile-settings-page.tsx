import { Button, SettingsRow, useToast } from "@hako/ui";
import { useCallback, useEffect, useState } from "react";
import { SessionList } from "../components/settings/session-list.js";
import { SettingsGroup } from "../components/settings/settings-group.js";
import { SettingsPageHeader } from "../components/settings/settings-page-header.js";
import { SignInSettings } from "../components/settings/sign-in-settings.js";
import { useSession } from "../lib/app-context.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { AccountSessionsState } from "../models/account-sessions-state.js";

export function ProfileSettingsPage() {
  const session = useSession();
  const toast = useToast();
  const [state, setState] = useState<AccountSessionsState>({ kind: "loading" });

  const reload = useCallback(async (signal?: AbortSignal) => {
    try {
      setState({ kind: "ready", sessions: await hako.account.sessions.list(signal) });
    } catch (err) {
      if (!signal?.aborted) setState({ kind: "error", message: errorMessage(err) });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void reload(controller.signal);
    return () => controller.abort();
  }, [reload]);

  function signOut() {
    session.signOut().catch((err: unknown) => {
      toast.show({ message: errorMessage(err), tone: "danger" });
    });
  }

  return (
    <div className="flex flex-col gap-8">
      <SettingsPageHeader
        title="Profile"
        description="Your sign-in and the devices signed in to Hako."
      />
      <SignInSettings onPasswordChanged={() => reload()} />
      <SettingsGroup title="Active sessions">
        <SessionList state={state} onChanged={() => reload()} />
      </SettingsGroup>
      <SettingsGroup title="Sign out">
        <SettingsRow label="Sign out" description="Sign out of Hako on this device.">
          <Button size="sm" onClick={signOut}>
            Sign out
          </Button>
        </SettingsRow>
      </SettingsGroup>
    </div>
  );
}
