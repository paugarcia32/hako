// Browsers refuse service workers outside https and localhost, where Hako still runs, just without sharing.
export function registerServiceWorker(): void {
  if (!window.isSecureContext || !("serviceWorker" in navigator)) return;
  void navigator.serviceWorker.register("/sw.js");
}
