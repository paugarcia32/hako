const storeHosts = [
  { host: "chromewebstore.google.com", path: "/" },
  { host: "chrome.google.com", path: "/webstore" },
  { host: "addons.mozilla.org", path: "/" },
  { host: "microsoftedge.microsoft.com", path: "/addons" },
];

export function isSavableUrl(url: string | undefined): url is string {
  if (!url || !URL.canParse(url)) return false;
  const { protocol, hostname, pathname } = new URL(url);
  if (protocol !== "http:" && protocol !== "https:") return false;
  return !storeHosts.some((s) => s.host === hostname && pathname.startsWith(s.path));
}
