export type SignedInSession = {
  email: string;
  // Admins see the instance's users in Settings.
  isAdmin: boolean;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
};
