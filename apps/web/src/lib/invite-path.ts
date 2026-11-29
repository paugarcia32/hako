const invitePattern = /^\/invite\/([A-Za-z0-9_-]+)\/?$/;

// The token of an invite link, which opens before its holder has an account.
export function inviteTokenOf(pathname: string): string | undefined {
  return invitePattern.exec(pathname)?.[1];
}
