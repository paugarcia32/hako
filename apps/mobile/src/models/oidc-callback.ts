export type OidcCallback = { kind: "session"; setCookie: string } | { kind: "error"; code: string };
