import ipaddr from "ipaddr.js";

// Anything but plain unicast is refused; `process` unwraps IPv4-mapped IPv6 like ::ffff:127.0.0.1.
export function isPublicAddress(address: string): boolean {
  if (!ipaddr.isValid(address)) return false;
  return ipaddr.process(address).range() === "unicast";
}
