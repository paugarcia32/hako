import type { ThemeChoice } from "../models/theme-choice.js";

export function themeColorContent(
  choice: ThemeChoice,
  systemContent: string,
  appBackground: string,
): string {
  return choice === "system" || appBackground === "" ? systemContent : appBackground;
}

// Each <meta name="theme-color"> in index.html keeps its own colour in data-system for "system".
export function syncThemeColor(doc: Document, choice: ThemeChoice): void {
  const appBackground = getComputedStyle(doc.documentElement).getPropertyValue("--bg-app").trim();
  for (const meta of doc.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.dataset.system ??= meta.content;
    meta.content = themeColorContent(choice, meta.dataset.system, appBackground);
  }
}
