import { minPasswordLength } from "@hako/schemas";
import { CenteredCard } from "../components/layout/centered-card.js";
import { CredentialsForm } from "../components/settings/credentials-form.js";
import { hako } from "../lib/hako-client.js";
import type { CredentialsFormValues } from "../models/credentials-form-values.js";

type Props = { onDone(email: string): void };

export function SetupPage({ onDone }: Props) {
  async function submit(values: CredentialsFormValues) {
    await hako.auth.signUp(values);
    onDone(values.email);
  }

  return (
    <CenteredCard title="Welcome to Hako" subtitle="Create the account that will own this Hako.">
      <CredentialsForm
        submitLabel="Create account"
        passwordAutoComplete="new-password"
        minPasswordLength={minPasswordLength}
        onSubmit={submit}
      />
    </CenteredCard>
  );
}
