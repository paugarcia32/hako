import { type FormEvent, useState } from "react";
import { errorMessage } from "../api/error-message.js";
import type { CredentialsFormValues } from "../models/credentials-form-values.js";
import { buttonClass, inputClass } from "./styles.js";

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
    <form onSubmit={handleSubmit} className="space-y-4">
      <label className="block space-y-1">
        <span className="text-sm">Email</span>
        <input
          className={inputClass}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm">Password</span>
        <input
          className={inputClass}
          type="password"
          autoComplete={passwordAutoComplete}
          required
          minLength={minPasswordLength}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="text-red-600 text-sm dark:text-red-400">
          {error}
        </p>
      )}
      <button type="submit" disabled={submitting} className={`${buttonClass} w-full`}>
        {submitLabel}
      </button>
    </form>
  );
}
