export type SignedInSession = {
  email: string;
  // Admins see the instance's users in Settings.
  isAdmin: boolean;
  oidcName?: string | undefined;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
};
