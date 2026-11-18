export function parseServerUrl(input: string): string | undefined {
  const trimmed = input.trim();
  if (!URL.canParse(trimmed)) return undefined;
  const url = new URL(trimmed);
  if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
  if (url.username || url.password || url.search || url.hash) return undefined;
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}`;
}

// Match patterns can't carry a port; one host pattern covers every port on that host.
export function hostPermissionPattern(serverUrl: string): string {
  const { protocol, hostname } = new URL(serverUrl);
  return `${protocol}//${hostname}/*`;
}

export function itemUrl(serverUrl: string, itemId: string): string {
  return `${serverUrl}/items/${encodeURIComponent(itemId)}`;
}
