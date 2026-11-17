export function defaultTitle(url: string): string {
  return url.trim().replace(/^https?:\/\//i, "");
}
