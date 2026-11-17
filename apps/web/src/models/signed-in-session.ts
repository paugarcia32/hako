export type SignedInSession = {
  email: string;
  signOut(): Promise<void>;
};
