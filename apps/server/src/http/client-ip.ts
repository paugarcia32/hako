import { BlockList, isIP } from "node:net";
import type { Context } from "hono";
import type { AppEnv } from "../models/app-env.js";

const lists = new WeakMap<readonly string[], BlockList>();

function normalize(address: string): string {
  // Node reports IPv4 clients of a dual-stack socket as IPv4-mapped IPv6.
  return address.startsWith("::ffff:") && isIP(address.slice(7)) === 4 ? address.slice(7) : address;
}

function trustedList(entries: readonly string[]): BlockList {
  let list = lists.get(entries);
  if (!list) {
    list = new BlockList();
    for (const entry of entries) {
      const [address = "", prefix] = entry.split("/");
      const type = isIP(address) === 6 ? "ipv6" : "ipv4";
      if (prefix === undefined) list.addAddress(address, type);
      else list.addSubnet(address, Number(prefix), type);
    }
    lists.set(entries, list);
  }
  return list;
}

function isTrusted(list: BlockList, address: string): boolean {
  const version = isIP(address);
  return version !== 0 && list.check(address, version === 6 ? "ipv6" : "ipv4");
}

// The socket's address, unless it is a trusted proxy: then the nearest address in
// X-Forwarded-For that isn't one. A client can prepend anything there, so it is read from the right.
export function clientIpFrom(
  socketAddress: string | undefined,
  forwardedFor: string | undefined,
  trustedProxies: readonly string[],
): string | undefined {
  if (!socketAddress) return undefined;
  const socket = normalize(socketAddress);
  const list = trustedList(trustedProxies);
  if (!isTrusted(list, socket) || !forwardedFor) return socket;
  const hops = forwardedFor
    .split(",")
    .map((hop) => normalize(hop.trim()))
    .filter((hop) => isIP(hop) !== 0);
  for (let i = hops.length - 1; i >= 0; i--) {
    const hop = hops[i];
    if (hop !== undefined && !isTrusted(list, hop)) return hop;
  }
  return hops[0] ?? socket;
}

export function clientIp(c: Context<AppEnv>): string | undefined {
  return clientIpFrom(
    c.env?.incoming?.socket.remoteAddress,
    c.req.header("X-Forwarded-For"),
    c.var.container.config.trustedProxies,
  );
}
