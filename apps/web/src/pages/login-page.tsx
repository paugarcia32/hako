import { signIn } from "../api/auth.js";
import { CenteredCard } from "../components/centered-card.js";
import { CredentialsForm } from "../components/credentials-form.js";
import type { CredentialsFormValues } from "../models/credentials-form-values.js";

type Props = { onDone(email: string): void };

export function LoginPage({ onDone }: Props) {
  async function submit(values: CredentialsFormValues) {
    await signIn(values);
    onDone(values.email);
  }

  return (
    <CenteredCard title="Hako" subtitle="Sign in to continue.">
      <CredentialsForm
        submitLabel="Sign in"
        passwordAutoComplete="current-password"
        onSubmit={submit}
      />
    </CenteredCard>
  );
}
