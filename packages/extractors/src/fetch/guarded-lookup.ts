import { isIPv6, type LookupFunction } from "node:net";
import type { ResolveHost } from "../models/resolve-host.js";
import { assertAddressesAllowed } from "./assert-host-allowed.js";

// Checks the addresses the socket actually connects to, so a DNS answer that changes
// between the pre-check and the connection (DNS rebinding) is still refused.
export function guardedLookup(resolveHost: ResolveHost): LookupFunction {
  return (hostname, options, callback) => {
    resolveHost(hostname).then(
      (addresses) => {
        try {
          assertAddressesAllowed(hostname, addresses);
        } catch (err) {
          if (err instanceof Error) callback(err, "", 0);
          return;
        }
        const entries = addresses.map((address) => ({ address, family: isIPv6(address) ? 6 : 4 }));
        const first = entries[0];
        if (options.all) callback(null, entries);
        else if (first) callback(null, first.address, first.family);
      },
      (err: Error) => callback(err, "", 0),
    );
  };
}
