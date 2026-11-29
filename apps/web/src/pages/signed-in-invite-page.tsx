import { Button, EmptyState } from "@hako/ui";
import { useSession } from "../lib/app-context.js";

// An invite link opened by someone who already has an account here.
export function SignedInInvitePage() {
  const session = useSession();
  return (
    <EmptyState
      icon="user"
      title="You're already signed in"
      description={`This invite is for someone without an account. You're signed in as ${session.email}; sign out first to use it.`}
      action={<Button onClick={() => void session.signOut()}>Sign out</Button>}
    />
  );
}
