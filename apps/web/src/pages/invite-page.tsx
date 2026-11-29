import { minPasswordLength } from "@hako/schemas";
import { Button, Input } from "@hako/ui";
import { useQuery } from "@tanstack/react-query";
import { type FormEvent, useState } from "react";
import { CenteredCard } from "../components/layout/centered-card.js";
import { errorMessage } from "../lib/error-message.js";
import { hako } from "../lib/hako-client.js";
import type { InvitePageProps } from "../models/invite-page-props.js";

export function InvitePage({ token, onDone }: InvitePageProps) {
  const invite = useQuery({
    queryKey: ["invite", token],
    queryFn: ({ signal }) => hako.invites.check(token, signal),
    retry: false,
  });
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await hako.invites.accept(token, { name, email, password });
      await hako.auth.signIn({ email, password });
      onDone();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (invite.isPending) return <CenteredCard title="Hako" subtitle="Opening your invite…" />;
  if (invite.isError) {
    return (
      <CenteredCard
        title="This invite doesn't work"
        subtitle="The link is wrong or was revoked. Ask whoever invited you for a new one."
      />
    );
  }
  if (invite.data.status !== "pending") {
    return (
      <CenteredCard
        title={
          invite.data.status === "used" ? "This invite was already used" : "This invite expired"
        }
        subtitle="Ask whoever invited you for a new one."
      />
    );
  }

  return (
    <CenteredCard
      title="Join Hako"
      subtitle={
        invite.data.role === "admin"
          ? "You were invited as an admin. Your library is private, like everyone's."
          : "You were invited to keep your own private library here."
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          label="Name"
          autoComplete="name"
          required
          maxLength={64}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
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
          autoComplete="new-password"
          required
          minLength={minPasswordLength}
          hint={`At least ${minPasswordLength} characters`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && (
          <p role="alert" className="text-danger text-sm">
            {error}
          </p>
        )}
        <Button type="submit" variant="primary" loading={busy}>
          Create account
        </Button>
      </form>
    </CenteredCard>
  );
}
