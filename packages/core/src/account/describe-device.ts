import type { SessionDevice } from "@hako/schemas";

// Order matters: Edge and Opera also say "Chrome", Chrome also says "Safari",
// iOS and Android also say "Mac OS X" and "Linux".
const browsers: ReadonlyArray<readonly [RegExp, string]> = [
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Version\/[\d.]+.*Safari\//, "Safari"],
];

const systems: ReadonlyArray<readonly [RegExp, string]> = [
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/CrOS/, "ChromeOS"],
  [/Windows/, "Windows"],
  [/Macintosh|Mac OS X/, "macOS"],
  [/Linux/, "Linux"],
];

function firstMatch(table: ReadonlyArray<readonly [RegExp, string]>, userAgent: string) {
  return table.find(([pattern]) => pattern.test(userAgent))?.[1];
}

export function describeDevice(userAgent: string | undefined): SessionDevice {
  const ua = userAgent ?? "";
  return {
    browser: firstMatch(browsers, ua) ?? "Unknown browser",
    os: firstMatch(systems, ua) ?? "Unknown OS",
  };
}
