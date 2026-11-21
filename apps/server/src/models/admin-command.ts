export type AdminCommand =
  | { kind: "help" }
  | { kind: "reset-password"; generate: boolean }
  | { kind: "change-email"; email: string };
