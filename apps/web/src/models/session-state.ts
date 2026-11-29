export type SessionState =
  | { kind: "loading" }
  | { kind: "needsSetup" }
  | { kind: "signedOut"; signupOpen: boolean }
  | { kind: "signedIn"; email: string; isAdmin: boolean }
  | { kind: "error"; message: string };
