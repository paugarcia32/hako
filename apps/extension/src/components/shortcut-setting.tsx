import { useEffect, useState } from "react";
import { browser } from "wxt/browser";
import { mutedTextClass, secondaryButtonClass } from "./styles.js";

async function saveShortcut(): Promise<string> {
  const commands = await browser.commands.getAll();
  return commands.find((command) => command.name === "save-page")?.shortcut ?? "";
}

export function ShortcutSetting() {
  const [shortcut, setShortcut] = useState<string>();

  useEffect(() => {
    const refresh = () => void saveShortcut().then(setShortcut);
    refresh();
    // The shortcut is changed in the browser's own page; read it again on return.
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  return (
    <section className="space-y-2">
      <h2 className="font-medium text-sm">Keyboard shortcut</h2>
      <p className={mutedTextClass}>
        Save the current page with{" "}
        {shortcut ? (
          <kbd className="rounded border border-stone-300 px-1.5 py-0.5 font-mono text-xs dark:border-stone-700">
            {shortcut}
          </kbd>
        ) : (
          "no shortcut yet"
        )}
        .
      </p>
      {import.meta.env.FIREFOX ? (
        <p className={mutedTextClass}>
          To change it, open Add-ons and themes, choose the gear button and then{" "}
          <em>Manage Extension Shortcuts</em>.
        </p>
      ) : (
        <button
          type="button"
          className={secondaryButtonClass}
          onClick={() => void browser.tabs.create({ url: "chrome://extensions/shortcuts" })}
        >
          Change shortcut
        </button>
      )}
    </section>
  );
}
