import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from "react";
import type { AppCommand } from "../models/app-command.js";
import type { CommandRegistry } from "../models/command-registry.js";
import type { OperationStack } from "../models/operation-stack.js";
import type { OverlayState } from "../models/overlay-state.js";
import type { PendingImportFile } from "../models/pending-import-file.js";
import type { ShortcutRegistry } from "../models/shortcut-registry.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import type { ThemeState } from "../models/theme-state.js";
import type { UploadsApi } from "../models/uploads-api.js";

export const ShortcutsContext = createContext<ShortcutRegistry | undefined>(undefined);
export const CommandsContext = createContext<CommandRegistry | undefined>(undefined);
export const ThemeContext = createContext<ThemeState | undefined>(undefined);
export const OverlayContext = createContext<OverlayState | undefined>(undefined);
export const OperationsContext = createContext<OperationStack | undefined>(undefined);
export const SessionContext = createContext<SignedInSession | undefined>(undefined);
export const ImportIntakeContext = createContext<PendingImportFile | undefined>(undefined);
export const PanelSlotContext = createContext<HTMLElement | undefined>(undefined);
const noUploads: UploadsApi = { uploads: [], retry() {}, dismiss() {}, settle() {} };
export const UploadsContext = createContext<UploadsApi>(noUploads);

function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) throw new Error(`${name} is missing from the component tree`);
  return value;
}

export function useTheme(): ThemeState {
  return required(useContext(ThemeContext), "ThemeContext");
}

export function useOperationStack(): OperationStack {
  return required(useContext(OperationsContext), "OperationsContext");
}

export function useImportIntake(): PendingImportFile {
  return required(useContext(ImportIntakeContext), "ImportIntakeContext");
}

export function useUploads(): UploadsApi {
  return useContext(UploadsContext);
}

export function useOverlays(): OverlayState {
  return required(useContext(OverlayContext), "OverlayContext");
}

export function useShortcutList() {
  const registry = required(useContext(ShortcutsContext), "ShortcutsContext");
  return useSyncExternalStore(registry.subscribe, registry.list);
}

export function useCommandList(): AppCommand[] {
  const registry = required(useContext(CommandsContext), "CommandsContext");
  return useSyncExternalStore(registry.subscribe, registry.list);
}

export function useShortcut(
  keys: string,
  label: string,
  run: () => void,
  allowInInputs = false,
): void {
  const registry = required(useContext(ShortcutsContext), "ShortcutsContext");
  const latest = useRef(run);
  latest.current = run;
  useEffect(
    () => registry.register({ keys, label, allowInInputs, run: () => latest.current() }),
    [registry, keys, label, allowInInputs],
  );
}

export function useCommand(command: AppCommand): void {
  const registry = required(useContext(CommandsContext), "CommandsContext");
  const latest = useRef(command);
  latest.current = command;
  const { id, label, group, icon, hint, keys } = command;
  useEffect(
    () =>
      registry.register({
        id,
        label,
        group,
        ...(icon && { icon }),
        ...(hint && { hint }),
        ...(keys && { keys }),
        run: () => latest.current.run(),
      }),
    [registry, id, label, group, icon, hint, keys],
  );
}

export function useSession(): SignedInSession {
  return required(useContext(SessionContext), "SessionContext");
}
