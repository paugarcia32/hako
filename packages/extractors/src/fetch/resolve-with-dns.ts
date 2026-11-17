import { lookup } from "node:dns/promises";
import type { ResolveHost } from "../models/resolve-host.js";

export const resolveWithDns: ResolveHost = async (hostname) => {
  const results = await lookup(hostname, { all: true, verbatim: true });
  return results.map((r) => r.address);
};
