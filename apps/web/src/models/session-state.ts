export type SessionState =
  | { kind: "loading" }
  | { kind: "needsSetup" }
  | { kind: "signedOut" }
  | { kind: "signedIn"; email: string }
  | { kind: "error"; message: string };
