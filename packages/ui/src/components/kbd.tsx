import { cx } from "../lib/cx.js";

type Props = { children: string; inverse?: boolean; className?: string };

export function Kbd({ children, inverse, className }: Props) {
  return (
    <span className={cx("inline-flex shrink-0 gap-0.5 touch:hidden", className)}>
      {children.split(" ").map((key) => (
        <kbd
          key={key}
          className={cx(
            "inline-flex h-4.5 min-w-4.5 items-center justify-center rounded-sm border px-1 font-mono text-mono-xs leading-none",
            inverse
              ? "border-current bg-transparent text-inherit opacity-80"
              : "border-default bg-app text-tertiary",
          )}
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
