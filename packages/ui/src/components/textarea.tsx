import { type ComponentProps, type ReactNode, useId } from "react";
import { cx } from "../lib/cx.js";
import { controlFrameClassName, controlInputClassName, Field, fieldMessageId } from "./field.js";

type Props = ComponentProps<"textarea"> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  mono?: boolean;
};

export function Textarea({ label, hint, error, mono, id, className, ...rest }: Props) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <Field id={inputId} label={label} hint={hint} error={error} className={className}>
      <div className={cx(controlFrameClassName(Boolean(error)), "items-stretch px-3 py-2")}>
        <textarea
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={(error ?? hint) ? fieldMessageId(inputId) : undefined}
          className={cx(
            controlInputClassName,
            "min-h-18 resize-y",
            mono ? "font-mono text-mono-xs" : "text-sm",
          )}
          {...rest}
        />
      </div>
    </Field>
  );
}
