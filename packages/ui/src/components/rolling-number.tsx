import { cx } from "../lib/cx.js";

type Props = {
  value: number | string;
  className?: string;
};

const digits = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

// Odometer: each digit slides to its new value; slots are keyed from the right so only changed digits move.
export function RollingNumber({ value, className }: Props) {
  const text = String(value);
  const chars = [...text];
  return (
    <span className={cx("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden className="inline-flex">
        {chars.map((char, index) => {
          const slot = chars.length - index;
          const digit = digits.indexOf(char);
          if (digit === -1) return <span key={`${slot}${char}`}>{char}</span>;
          return (
            <span key={slot} className="inline-block h-lh overflow-hidden">
              <span
                className="flex flex-col transition-transform duration-base ease-out"
                style={{ transform: `translateY(${-digit}lh)` }}
              >
                {digits.map((d) => (
                  <span key={d} className="h-lh">
                    {d}
                  </span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
