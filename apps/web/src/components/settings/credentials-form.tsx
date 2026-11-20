import { Button, Input } from "@hako/ui";
import { type FormEvent, useState } from "react";
import { errorMessage } from "../../lib/error-message.js";
import type { CredentialsFormValues } from "../../models/credentials-form-values.js";

type Props = {
  submitLabel: string;
  passwordAutoComplete: "current-password" | "new-password";
  minPasswordLength?: number;
  onSubmit(values: CredentialsFormValues): Promise<void>;
};

export function CredentialsForm({
  submitLabel,
  passwordAutoComplete,
  minPasswordLength,
  onSubmit,
}: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(undefined);
    try {
      await onSubmit({ email, password });
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <Input
        label="Password"
        type="password"
        autoComplete={passwordAutoComplete}
        required
        minLength={minPasswordLength}
        hint={minPasswordLength ? `At least ${minPasswordLength} characters.` : undefined}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {error && (
        <p role="alert" className="text-danger text-sm">
          {error}
        </p>
      )}
      <Button type="submit" variant="primary" loading={submitting} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
