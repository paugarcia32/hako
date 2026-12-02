import { cx, Icon } from "@hako/ui";
import { useEffect, useRef, useState } from "react";

type Props = {
  target: string;
  maxFileMb: number;
  sidebarShown: boolean;
};

const dots = (color: string) => `radial-gradient(circle, var(${color}) 1px, transparent 1.5px)`;

function hasFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

export function DropOverlay({ target, maxFileMb, sidebarShown }: Props) {
  const [over, setOver] = useState(false);
  const zone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Counted, because entering a child element fires dragleave on its parent.
    let depth = 0;
    const enter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth += 1;
      setOver(true);
    };
    const leave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setOver(false);
    };
    const end = () => {
      depth = 0;
      setOver(false);
    };
    const follow = (event: DragEvent) => {
      const el = zone.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty("--x", `${event.clientX - rect.left}px`);
      el.style.setProperty("--y", `${event.clientY - rect.top}px`);
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragleave", leave);
    window.addEventListener("dragover", follow);
    window.addEventListener("drop", end);
    window.addEventListener("dragend", end);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("dragover", follow);
      window.removeEventListener("drop", end);
      window.removeEventListener("dragend", end);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={cx(
        "pointer-events-none fixed inset-y-0 right-0 left-0 z-40 p-4 transition-opacity duration-fast ease-out",
        sidebarShown && "md:left-(--sidebar-width)",
        over ? "opacity-100" : "opacity-0",
      )}
    >
      <div
        ref={zone}
        className="relative grid h-full place-items-center overflow-hidden rounded-lg border border-control border-dashed bg-surface"
      >
        <div
          className="absolute inset-0"
          style={{ backgroundImage: dots("--text-faint"), backgroundSize: "12px 12px" }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: dots("--text-secondary"),
            backgroundSize: "12px 12px",
            maskImage:
              "radial-gradient(140px circle at var(--x, -999px) var(--y, -999px), black, transparent)",
          }}
        />
        <div className="relative flex flex-col items-center gap-2 rounded-lg bg-surface px-6 py-4 text-center">
          <Icon name="upload" size="card" className="text-secondary" />
          <p className="text-base-medium text-primary">Drop to save to {target}</p>
          <p className="text-secondary text-sm">
            PDF, images, Markdown or text · up to {maxFileMb} MB each
          </p>
        </div>
      </div>
    </div>
  );
}
