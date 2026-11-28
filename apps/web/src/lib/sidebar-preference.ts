const storageKey = "hako:sidebar";

export function parseSidebarHidden(stored: string | null): boolean {
  return stored === "hidden";
}

export function readSidebarHidden(): boolean {
  try {
    return parseSidebarHidden(localStorage.getItem(storageKey));
  } catch {
    return false;
  }
}

export function storeSidebarHidden(hidden: boolean): void {
  try {
    if (hidden) localStorage.setItem(storageKey, "hidden");
    else localStorage.removeItem(storageKey);
  } catch {
    // Storage can be blocked (private mode); the sidebar still hides for this page.
  }
}
