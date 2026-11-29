import { describe, expect, it } from "vitest";
import { clientIpFrom } from "./client-ip.js";

const proxies = ["172.16.0.0/12", "10.0.0.5", "fd00::/8"];

describe("clientIpFrom", () => {
  it("takes the socket address when no proxy is trusted, whatever the header says", () => {
    expect(clientIpFrom("203.0.113.7", "198.51.100.1", [])).toBe("203.0.113.7");
    expect(clientIpFrom("::ffff:203.0.113.7", undefined, [])).toBe("203.0.113.7");
  });

  it("takes the nearest untrusted hop behind a trusted proxy", () => {
    expect(clientIpFrom("172.18.0.2", "198.51.100.1", proxies)).toBe("198.51.100.1");
    expect(clientIpFrom("::ffff:172.18.0.2", "6.6.6.6, 198.51.100.1, 10.0.0.5", proxies)).toBe(
      "198.51.100.1",
    );
    expect(clientIpFrom("fd12::1", "2001:db8::9", proxies)).toBe("2001:db8::9");
  });

  it("ignores the header of a client that isn't a trusted proxy", () => {
    expect(clientIpFrom("203.0.113.7", "10.0.0.5", proxies)).toBe("203.0.113.7");
  });

  it("falls back to what is there when every hop is trusted or the header is junk", () => {
    expect(clientIpFrom("172.18.0.2", "10.0.0.5", proxies)).toBe("10.0.0.5");
    expect(clientIpFrom("172.18.0.2", "not an ip", proxies)).toBe("172.18.0.2");
  });
});
