export type SessionState =
  | { kind: "loading" }
  | { kind: "needsSetup" }
  | { kind: "signedOut" }
  | { kind: "signedIn"; email: string; isAdmin: boolean }
  | { kind: "error"; message: string };
