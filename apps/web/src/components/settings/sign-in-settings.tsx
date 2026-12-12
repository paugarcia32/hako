import { Button, SettingsRow } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSession } from "../../lib/app-context.js";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { oidcErrorIn } from "../../lib/oidc-return.js";
import { ChangeEmailDialog } from "./change-email-dialog.js";
import { ChangePasswordDialog } from "./change-password-dialog.js";
import { LinkOidcDialog } from "./link-oidc-dialog.js";
import { SettingsGroup } from "./settings-group.js";

type Props = { onPasswordChanged(): Promise<void> };

export function SignInSettings({ onPasswordChanged }: Props) {
  const session = useSession();
  const methods = useQuery({
    queryKey: ["account", "sign-in-methods"],
    queryFn: ({ signal }) => hako.account.signInMethods(signal),
  });
  const [linkError] = useState(() => oidcErrorIn(window.location.search));
  const [changingEmail, setChangingEmail] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [linking, setLinking] = useState(false);
  const withoutPassword = methods.data?.password === false;

  return (
    <SettingsGroup title="Sign-in">
      <SettingsRow label="Email" description={session.email}>
        {!withoutPassword && (
          <Button size="sm" onClick={() => setChangingEmail(true)}>
            Change
          </Button>
        )}
      </SettingsRow>
      <SettingsRow
        label="Password"
        description={
          withoutPassword
            ? "You don't have one. An admin can set it in Settings → Users; you need it to change your email."
            : undefined
        }
      >
        {!withoutPassword && (
          <Button size="sm" onClick={() => setChangingPassword(true)}>
            Change password
          </Button>
        )}
      </SettingsRow>
      {session.oidcName && (
        <SettingsRow
          label={session.oidcName}
          description={
            methods.error
              ? errorMessage(methods.error)
              : (linkError ??
                (methods.data?.oidc
                  ? "Linked. You can sign in with it."
                  : "Link it to sign in without your password."))
          }
        >
          {methods.data?.password && (
            <Button size="sm" onClick={() => setLinking(true)}>
              {methods.data.oidc ? "Link again…" : "Link…"}
            </Button>
          )}
        </SettingsRow>
      )}
      <ChangeEmailDialog
        open={changingEmail}
        onOpenChange={setChangingEmail}
        onChanged={() => session.refresh()}
      />
      <ChangePasswordDialog
        open={changingPassword}
        onOpenChange={setChangingPassword}
        onChanged={onPasswordChanged}
      />
      {session.oidcName && (
        <LinkOidcDialog name={session.oidcName} open={linking} onOpenChange={setLinking} />
      )}
    </SettingsGroup>
  );
}
