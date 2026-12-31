import type { CookieJar } from "./cookie-jar.js";

export type SessionFetchOptions = {
  readJar: () => CookieJar;
  writeJar: (jar: CookieJar) => void;
  // The server no longer knows the session: the app shows sign-in again.
  onSignedOut: () => void;
  fetch?: typeof fetch;
};
