import { Button } from "@hako/ui";
import { useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import { hako } from "../../lib/hako-client.js";
import { oidcErrorIn, oidcReturnUrl } from "../../lib/oidc-return.js";

type Props = { name: string };

export function OidcSignInButton({ name }: Props) {
  const [error, setError] = useState(() => oidcErrorIn(window.location.search));
  const [busy, setBusy] = useState(false);

  async function signIn() {
    setBusy(true);
    setError(undefined);
    try {
      const returnTo = oidcReturnUrl(window.location.href);
      window.location.assign(await hako.auth.oidcSignInUrl(returnTo, returnTo));
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <div className="mb-6 flex flex-col gap-4 border-b pb-6">
      <Button loading={busy} onClick={signIn} className="w-full">
        Continue with {name}
      </Button>
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
