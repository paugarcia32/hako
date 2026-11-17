import { isIP } from "node:net";
import type { ResolveHost } from "../models/resolve-host.js";
import { fetchError } from "./fetch-error.js";
import { isPublicAddress } from "./is-public-address.js";

export function blockedError(hostname: string) {
  return fetchError("fetch_blocked", "This address is private and cannot be fetched", {
    host: hostname,
  });
}

export function assertAddressesAllowed(hostname: string, addresses: string[]): void {
  if (addresses.length === 0) {
    throw fetchError("fetch_network", "The host name could not be resolved", { host: hostname });
  }
  if (!addresses.every(isPublicAddress)) throw blockedError(hostname);
}

export async function assertHostAllowed(hostname: string, resolveHost: ResolveHost) {
  const host = hostname.replace(/^\[(.*)\]$/, "$1");
  const addresses = isIP(host) ? [host] : await resolveHost(host);
  assertAddressesAllowed(host, addresses);
}
