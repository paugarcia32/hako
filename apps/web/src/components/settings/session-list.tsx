import type { SessionSummary } from "@hako/schemas";
import { Button, EmptyState, SettingsRow, Skeleton, useToast } from "@hako/ui";
import { useState } from "react";
import { formatDateTime } from "../../lib/format.js";
import { hako } from "../../lib/hako-client.js";
import type { AccountSessionsState } from "../../models/account-sessions-state.js";
import { ConfirmDialog } from "../shared/confirm-dialog.js";

type Props = { state: AccountSessionsState; onChanged(): Promise<void> };

function deviceName(session: SessionSummary): string {
  return `${session.device.browser} on ${session.device.os}`;
}

function describeSession(session: SessionSummary): string {
  return [
    session.ipAddress,
    `Signed in ${formatDateTime(session.createdAt)}`,
    `Active ${formatDateTime(session.lastActiveAt)}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function SessionList({ state, onChanged }: Props) {
  const toast = useToast();
  const [revoking, setRevoking] = useState<SessionSummary>();
  const [revokingOthers, setRevokingOthers] = useState(false);

  async function revoke(session: SessionSummary) {
    await hako.account.sessions.revoke(session.id);
    toast.show({ message: `Signed out ${deviceName(session)}`, tone: "success" });
    await onChanged();
  }

  async function revokeOthers() {
    await hako.account.sessions.revokeOthers();
    toast.show({ message: "Signed out all other devices", tone: "success" });
    await onChanged();
  }

  if (state.kind === "loading") return <Skeleton variant="row" count={2} />;
  if (state.kind === "error") {
    return (
      <p role="alert" className="text-danger text-sm">
        {state.message}
      </p>
    );
  }
  if (state.sessions.length === 0) {
    return <EmptyState icon="user" title="No active sessions" />;
  }

  const hasOthers = state.sessions.some((session) => !session.current);

  return (
    <>
      {state.sessions.map((session) => (
        <SettingsRow
          key={session.id}
          label={deviceName(session)}
          description={describeSession(session)}
        >
          {session.current ? (
            <span className="inline-flex h-5 items-center whitespace-nowrap rounded-full border border-strong px-2 text-secondary text-xs-medium">
              This device
            </span>
          ) : (
            <Button variant="danger" size="sm" onClick={() => setRevoking(session)}>
              Revoke
            </Button>
          )}
        </SettingsRow>
      ))}
      {hasOthers && (
        <SettingsRow label="Other devices" description="Sign out every device except this one.">
          <Button variant="danger" size="sm" onClick={() => setRevokingOthers(true)}>
            Sign out all other devices
          </Button>
        </SettingsRow>
      )}
      <ConfirmDialog
        open={revoking !== undefined}
        onOpenChange={(open) => {
          if (!open) setRevoking(undefined);
        }}
        title={`Sign out ${revoking ? deviceName(revoking) : ""}?`}
        description="That device will need to log in again."
        confirmLabel="Sign out"
        onConfirm={async () => {
          if (revoking) await revoke(revoking);
        }}
      />
      <ConfirmDialog
        open={revokingOthers}
        onOpenChange={setRevokingOthers}
        title="Sign out all other devices?"
        description="Every device except this one will need to log in again."
        confirmLabel="Sign out all"
        onConfirm={revokeOthers}
      />
    </>
  );
}
