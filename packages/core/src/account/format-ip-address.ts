function longestZeroRun(groups: string[]) {
  let best = { start: -1, length: 0 };
  let start = -1;
  groups.forEach((group, index) => {
    if (group !== "0") {
      start = -1;
      return;
    }
    if (start === -1) start = index;
    const length = index - start + 1;
    if (length > best.length) best = { start, length };
  });
  return best;
}

// Better Auth stores IPv6 addresses expanded and cut to their /64 network
// ("2a01:04f8:0001:0002:0000:0000:0000:0000"); show them the short way, and drop
// the all-zero one that loopback ("::1") becomes.
export function formatIpAddress(ip: string | undefined): string | undefined {
  if (!ip?.includes(":")) return ip || undefined;
  const groups = ip.split(":").map((group) => group.replace(/^0+(?=.)/, "").toLowerCase());
  if (groups.length !== 8) return ip;
  const run = longestZeroRun(groups);
  if (run.length === 8) return undefined;
  if (run.length < 2) return groups.join(":");
  const head = groups.slice(0, run.start).join(":");
  const tail = groups.slice(run.start + run.length).join(":");
  return `${head}::${tail}`;
}
