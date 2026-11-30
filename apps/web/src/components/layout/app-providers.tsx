import { ToastProvider } from "@hako/ui";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import {
  CommandsContext,
  OperationsContext,
  ShortcutsContext,
  ThemeContext,
} from "../../lib/app-context.js";
import { createCommandRegistry } from "../../lib/command-registry.js";
import { createOperationStack } from "../../lib/operation-stack.js";
import { createShortcutRegistry } from "../../lib/shortcut-registry.js";
import { applyThemeChoice, readThemeChoice, storeThemeChoice } from "../../lib/theme.js";
import { syncThemeColor } from "../../lib/theme-color.js";
import type { ThemeChoice } from "../../models/theme-choice.js";

type Props = { children: ReactNode };

export function AppProviders({ children }: Props) {
  const [shortcuts] = useState(() => createShortcutRegistry());
  const [commands] = useState(() => createCommandRegistry());
  const [operations] = useState(() => createOperationStack());
  const [choice, setChoice] = useState<ThemeChoice>(readThemeChoice);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => shortcuts.handle(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shortcuts]);

  useEffect(() => {
    applyThemeChoice(document.documentElement, choice);
    syncThemeColor(document, choice);
    storeThemeChoice(choice);
  }, [choice]);

  const theme = useMemo(() => ({ choice, setChoice }), [choice]);

  return (
    <ThemeContext.Provider value={theme}>
      <ShortcutsContext.Provider value={shortcuts}>
        <CommandsContext.Provider value={commands}>
          <OperationsContext.Provider value={operations}>
            <ToastProvider>{children}</ToastProvider>
          </OperationsContext.Provider>
        </CommandsContext.Provider>
      </ShortcutsContext.Provider>
    </ThemeContext.Provider>
  );
}
