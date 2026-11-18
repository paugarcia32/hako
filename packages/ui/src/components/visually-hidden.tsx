import { VisuallyHidden as VisuallyHiddenPrimitive } from "radix-ui";
import type { ReactNode } from "react";

type Props = { children: ReactNode };

export function VisuallyHidden({ children }: Props) {
  return <VisuallyHiddenPrimitive.Root>{children}</VisuallyHiddenPrimitive.Root>;
}
