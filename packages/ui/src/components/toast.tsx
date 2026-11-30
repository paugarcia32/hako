import { Toast as ToastPrimitive } from "radix-ui";
import { type ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { ToastContext } from "../lib/toast-context.js";
import type { IconName } from "../models/icon-name.js";
import type { QueuedToast } from "../models/queued-toast.js";
import type { ToastMessage } from "../models/toast-message.js";
import type { ToastTone } from "../models/toast-tone.js";
import { Button } from "./button.js";
import { Icon } from "./icon.js";
import { IconButton } from "./icon-button.js";

type ProviderProps = { children: ReactNode };
type ToastProps = ToastMessage & { onOpenChange?(open: boolean): void; open?: boolean };

const maxVisible = 2;
const toneIcon: Record<ToastTone, IconName | undefined> = {
  neutral: undefined,
  success: "checkCircle",
  danger: "alert",
};
const toneClass: Record<ToastTone, string> = {
  neutral: "text-secondary",
  success: "text-success",
  danger: "text-danger",
};

export function Toast({
  message,
  tone = "neutral",
  icon,
  action,
  secondaryAction,
  duration = 5000,
  open,
  onOpenChange,
}: ToastProps) {
  const iconName = icon ?? toneIcon[tone];
  return (
    <ToastPrimitive.Root
      open={open}
      onOpenChange={onOpenChange}
      duration={duration}
      className="inline-flex min-h-11 w-max max-w-120 items-center gap-3 rounded-md border bg-surface py-2 pr-2 pl-4 text-primary text-sm shadow-float data-[state=open]:animate-rise"
    >
      {iconName && <Icon name={iconName} className={toneClass[tone]} />}
      <ToastPrimitive.Description className="min-w-0 flex-1">{message}</ToastPrimitive.Description>
      <div className="inline-flex items-center gap-0.5">
        {action && (
          <ToastPrimitive.Action altText={action.label} asChild>
            <Button variant="link" size="sm" onClick={action.onClick}>
              {action.label}
            </Button>
          </ToastPrimitive.Action>
        )}
        {secondaryAction && (
          <ToastPrimitive.Action altText={secondaryAction.label} asChild>
            <Button variant="ghost" size="sm" onClick={secondaryAction.onClick}>
              {secondaryAction.label}
            </Button>
          </ToastPrimitive.Action>
        )}
        <ToastPrimitive.Close asChild>
          <IconButton icon="x" label="Dismiss" size="sm" />
        </ToastPrimitive.Close>
      </div>
    </ToastPrimitive.Root>
  );
}

export function ToastProvider({ children }: ProviderProps) {
  const [toasts, setToasts] = useState<QueuedToast[]>([]);
  const nextId = useRef(0);

  const show = useCallback((toast: ToastMessage) => {
    nextId.current += 1;
    const queued = { ...toast, id: nextId.current };
    setToasts((current) => [...current, queued].slice(-maxVisible));
  }, []);
  const api = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={api}>
      <ToastPrimitive.Provider swipeDirection="down">
        {children}
        {toasts.map(({ id, ...toast }) => (
          <Toast
            key={id}
            {...toast}
            onOpenChange={(open) => {
              if (!open) setToasts((current) => current.filter((t) => t.id !== id));
            }}
          />
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-6 left-1/2 z-70 mb-safe flex -translate-x-1/2 flex-col items-center gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}
