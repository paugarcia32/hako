export type SessionState =
  | { kind: "loading" }
  | { kind: "needsSetup" }
  | { kind: "signedOut"; signupOpen: boolean; oidcName?: string | undefined }
  | { kind: "signedIn"; email: string; isAdmin: boolean; oidcName?: string | undefined }
  | { kind: "error"; message: string };
