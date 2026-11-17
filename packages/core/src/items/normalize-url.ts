import { ValidationError } from "../errors.js";

const trackingParams = new Set([
  "fbclid",
  "gclid",
  "dclid",
  "gbraid",
  "wbraid",
  "msclkid",
  "yclid",
  "twclid",
  "igshid",
  "mc_cid",
  "mc_eid",
  "_ga",
  "_gl",
]);

function isTrackingParam(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith("utm_") || trackingParams.has(lower);
}

export function normalizeUrl(input: string): string {
  const raw = input.trim();
  if (!URL.canParse(raw)) {
    throw new ValidationError("invalid_url", "The URL is not valid", { url: input });
  }
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ValidationError("unsupported_url", "Only http and https URLs can be saved", {
      url: input,
    });
  }

  url.hash = "";
  const params = [...url.searchParams].filter(([name]) => !isTrackingParam(name));
  params.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  url.search = new URLSearchParams(params).toString();
  return url.toString();
}
