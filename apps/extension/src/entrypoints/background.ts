import { browser } from "wxt/browser";
import { defineBackground } from "wxt/utils/define-background";
import { clientFor, loadConnection } from "../lib/connection-store.js";
import { saveUrl } from "../lib/save-url.js";

const badgeClearMs = 3000;

async function showBadge(tabId: number | undefined, text: string, color: string, title: string) {
  if (tabId === undefined) return;
  await browser.action.setBadgeBackgroundColor({ tabId, color });
  await browser.action.setBadgeText({ tabId, text });
  await browser.action.setTitle({ tabId, title });
  setTimeout(() => {
    void browser.action.setBadgeText({ tabId, text: "" });
    void browser.action.setTitle({ tabId, title: "Save to Hako" });
  }, badgeClearMs);
}

async function saveInBackground(url: string | undefined, tabId: number | undefined) {
  const settings = await loadConnection();
  const outcome = await saveUrl(settings && clientFor(settings), url);
  switch (outcome.kind) {
    case "saved":
      return showBadge(tabId, "✓", "#16a34a", outcome.created ? "Saved" : "Already saved");
    case "notConfigured":
      return browser.runtime.openOptionsPage();
    case "restricted":
      return showBadge(tabId, "!", "#d97706", "This page can't be saved");
    case "error":
      return showBadge(tabId, "!", "#dc2626", outcome.error.message);
  }
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    browser.contextMenus.create({
      id: "save-page",
      title: "Save page to Hako",
      contexts: ["page"],
    });
    browser.contextMenus.create({
      id: "save-link",
      title: "Save link to Hako",
      contexts: ["link"],
    });
  });

  browser.contextMenus.onClicked.addListener((info, tab) => {
    const url = info.menuItemId === "save-link" ? info.linkUrl : (tab?.url ?? info.pageUrl);
    void saveInBackground(url, tab?.id);
  });

  browser.commands.onCommand.addListener(async (command) => {
    if (command !== "save-page") return;
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    await saveInBackground(tab?.url, tab?.id);
  });
});
