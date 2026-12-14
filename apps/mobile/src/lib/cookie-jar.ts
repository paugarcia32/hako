import type { CookieJar } from "../models/cookie-jar.js";

// Splits a folded `Set-Cookie` header on the commas between cookies, not the ones in `Expires`.
function splitSetCookie(header: string): string[] {
  return header
    .split(/,(?=\s*[^;,=\s]+=)/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function expiry(attributes: string[], now: number): number | undefined {
  for (const attribute of attributes) {
    const [rawKey = "", ...rest] = attribute.split("=");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join("=").trim();
    if (key === "max-age" && /^-?\d+$/.test(value)) return now + Number(value) * 1000;
    if (key === "expires") {
      const time = Date.parse(value);
      if (!Number.isNaN(time)) return time;
    }
  }
  return undefined;
}

export function mergeSetCookie(jar: CookieJar, header: string, now = Date.now()): CookieJar {
  const next: CookieJar = { ...jar };
  for (const cookie of splitSetCookie(header)) {
    const [pair = "", ...attributes] = cookie.split(";");
    const separator = pair.indexOf("=");
    if (separator <= 0) continue;
    const name = pair.slice(0, separator).trim();
    const value = pair.slice(separator + 1).trim();
    const expiresAt = expiry(attributes, now);
    if (value === "" || (expiresAt !== undefined && expiresAt <= now)) {
      delete next[name];
      continue;
    }
    next[name] = expiresAt === undefined ? { value } : { value, expiresAt };
  }
  return next;
}

export function cookieHeader(jar: CookieJar, now = Date.now()): string {
  return Object.entries(jar)
    .filter(([, cookie]) => cookie.expiresAt === undefined || cookie.expiresAt > now)
    .map(([name, cookie]) => `${name}=${cookie.value}`)
    .join("; ");
}

// Better Auth keeps the OAuth state in `<prefix>.oauth_state` when it stores it in a cookie.
export function oauthState(jar: CookieJar): string | undefined {
  return Object.entries(jar).find(([name]) => name.endsWith(".oauth_state"))?.[1].value;
}
