import { describe, expect, it } from "vitest";
import { formatIpAddress } from "./format-ip-address.js";

describe("formatIpAddress", () => {
  it.each([
    ["an IPv4 address", "192.168.1.20", "192.168.1.20"],
    ["a /64 IPv6 network", "2a01:04f8:0001:0002:0000:0000:0000:0000", "2a01:4f8:1:2::"],
    ["zeros in the middle", "2001:0db8:0000:0000:0000:ff00:0042:8329", "2001:db8::ff00:42:8329"],
    ["a single zero group", "2001:0db8:0000:0001:0001:0001:0001:0001", "2001:db8:0:1:1:1:1:1"],
    ["an already short address", "2001:db8::1", "2001:db8::1"],
  ])("formats %s", (_name, ip, expected) => {
    expect(formatIpAddress(ip)).toBe(expected);
  });

  it.each([
    ["the masked loopback", "0000:0000:0000:0000:0000:0000:0000:0000"],
    ["an empty value", ""],
    ["no value", undefined],
  ])("drops %s", (_name, ip) => {
    expect(formatIpAddress(ip)).toBeUndefined();
  });
});
