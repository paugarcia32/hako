import { Button, SettingsRow, SettingsSection } from "@hako/ui";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import type { AccountSessionsState } from "../../models/account-sessions-state.js";
import { ChangeEmailDialog } from "./change-email-dialog.js";
import { ChangePasswordDialog } from "./change-password-dialog.js";
import { SessionList } from "./session-list.js";

export function AccountSection() {
  const session = useSession();
  const [state, setState] = useState<AccountSessionsState>({ kind: "loading" });
  const [changingEmail, setChangingEmail] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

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

  return (
    <SettingsSection
      id="account"
      title="Account"
      description="Your login and the devices signed in to Hako."
    >
      <SettingsRow label="Email" description={session.email}>
        <Button size="sm" onClick={() => setChangingEmail(true)}>
          Change
        </Button>
      </SettingsRow>
      <SettingsRow label="Password">
        <Button size="sm" onClick={() => setChangingPassword(true)}>
          Change password
        </Button>
      </SettingsRow>
      <h3 className="pt-4 pb-1 text-secondary text-sm-medium">Active sessions</h3>
      <SessionList state={state} onChanged={() => reload()} />
      <ChangeEmailDialog
        open={changingEmail}
        onOpenChange={setChangingEmail}
        onChanged={() => session.refresh()}
      />
      <ChangePasswordDialog
        open={changingPassword}
        onOpenChange={setChangingPassword}
        onChanged={() => reload()}
      />
    </SettingsSection>
  );
}
