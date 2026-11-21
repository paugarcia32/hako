export type SignedInSession = {
  email: string;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
};
