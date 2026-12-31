// "hako.home.lan" → "https://hako.home.lan"; keeps an explicit http:// for servers on the LAN.
export function normalizeServerUrl(input: string): string | undefined {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (trimmed === "" || /^[a-z][a-z0-9+.-]*:$/i.test(trimmed)) return undefined;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(withScheme)) return undefined;
  const url = new URL(withScheme);
  if (url.protocol !== "https:" && url.protocol !== "http:") return undefined;
  if (url.hostname === "") return undefined;
  return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
}

// What the sign-in screen shows: the host without the scheme when it is https.
export function displayServerUrl(url: string): string {
  return url.replace(/^https:\/\//, "");
}
