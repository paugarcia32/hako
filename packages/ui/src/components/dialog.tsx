import { Dialog as DialogPrimitive } from "radix-ui";
import type { ReactNode } from "react";
import { cx } from "../lib/cx.js";
import { IconButton } from "./icon-button.js";

type Props = {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
};

export const overlayClassName =
  "fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-overlay p-6 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in";

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  actions,
  children,
  className,
}: Props) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className={overlayClassName}>
          <DialogPrimitive.Content
            {...(description ? {} : { "aria-describedby": undefined })}
            className={cx(
              "flex w-full max-w-md flex-col data-[state=closed]:animate-fade-out data-[state=open]:animate-settle gap-4 rounded-lg border bg-surface p-6 shadow-dialog outline-none",
              className,
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <DialogPrimitive.Title className="text-base-medium text-primary">
                  {title}
                </DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-1 text-secondary text-sm">
                    {description}
                  </DialogPrimitive.Description>
                ) : null}
              </div>
              <DialogPrimitive.Close asChild>
                <IconButton icon="x" label="Close" size="sm" className="-mt-0.5 -mr-1.5" />
              </DialogPrimitive.Close>
            </div>
            {children && <div className="flex flex-col gap-4">{children}</div>}
            {actions && <div className="flex items-center justify-end gap-2">{actions}</div>}
          </DialogPrimitive.Content>
        </DialogPrimitive.Overlay>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
