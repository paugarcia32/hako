import { cx, HoverHighlight, useHoverHighlight } from "@hako/ui";
import { type MouseEvent, type RefObject, useEffect, useRef, useState } from "react";
import { currentHeading, headingIds } from "../../lib/reader-headings.js";
import type { ReaderHeading } from "../../models/reader-heading.js";

type Props = {
  // The reader whose h2 and h3 headings the rail lists.
  contentRef: RefObject<HTMLElement | null>;
  // Changes when the text changes, so the headings are read again.
  contentKey: string;
};

const spyOffset = 140;
const landingOffset = 24;
const openDelay = 120;
const closeDelay = 180;

export function ReaderContentsRail({ contentRef, contentKey }: Props) {
  const [headings, setHeadings] = useState<ReaderHeading[]>([]);
  const [current, setCurrent] = useState(0);
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // A section picked in the rail stays current until the user scrolls on their own, even when
  // the page ends before its heading can reach the top.
  const picked = useRef<number | null>(null);
  const highlight = useHoverHighlight<HTMLElement>(
    "[data-rail-row]",
    "[data-rail-row][aria-current=location]",
    `${current} ${open}`,
  );

  useEffect(() => {
    const elements = [
      ...(contentRef.current?.querySelectorAll<HTMLElement>(".reader h2, .reader h3") ?? []),
    ];
    const ids = headingIds(elements.map((el) => el.textContent ?? ""));
    elements.forEach((el, index) => {
      el.id ||= ids[index] ?? "";
    });
    setHeadings(
      elements.map((el) => ({
        id: el.id,
        text: el.textContent ?? "",
        level: el.tagName === "H3" ? 3 : 2,
      })),
    );
    let frame = 0;
    const spy = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (picked.current !== null) return;
        const atEnd =
          window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
        setCurrent(
          currentHeading(
            elements.map((el) => el.getBoundingClientRect().top),
            spyOffset,
            atEnd,
          ),
        );
      });
    };
    const release = () => {
      if (picked.current === null) return;
      picked.current = null;
      spy();
    };
    const userScrolls = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
    spy();
    window.addEventListener("scroll", spy, { passive: true });
    for (const type of userScrolls) window.addEventListener(type, release, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", spy);
      for (const type of userScrolls) window.removeEventListener(type, release);
    };
  }, [contentKey]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function later(next: boolean, delay: number) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  }

  function jump(event: MouseEvent<HTMLAnchorElement>, id: string, index: number) {
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    picked.current = index;
    setCurrent(index);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: target.getBoundingClientRect().top + window.scrollY - landingOffset,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  if (headings.length < 2) return null;

  return (
    <nav
      ref={highlight.containerRef}
      aria-label="Contents"
      onPointerEnter={() => later(true, openDelay)}
      onPointerLeave={() => later(false, closeDelay)}
      onFocus={() => {
        clearTimeout(timer.current);
        setOpen(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) later(false, closeDelay);
      }}
      className="sticky top-6 ml-auto flex w-full max-w-60 flex-col py-2"
    >
      {open && <HoverHighlight box={highlight.box} />}
      {headings.map((heading, index) => (
        <a
          key={heading.id}
          href={`#${heading.id}`}
          title={heading.text}
          data-rail-row
          aria-current={index === current ? "location" : undefined}
          onClick={(event) => jump(event, heading.id, index)}
          style={open ? { transitionDelay: `calc(var(--duration-stagger) * ${index})` } : undefined}
          className={cx(
            "relative flex items-center overflow-hidden rounded-md px-2 text-secondary text-sm no-underline transition-[height] duration-slow ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring",
            open ? "h-8" : "h-2",
            index === current && "text-primary text-sm-medium",
          )}
        >
          <span
            aria-hidden
            className={cx(
              "absolute top-1/2 left-2 -mt-px h-0.5 rounded-full transition-[opacity,background-color] duration-fast ease-out",
              heading.level === 2 ? "w-4" : "w-2",
              index === current ? "bg-(--text-primary)" : "bg-(--text-faint)",
              open && "opacity-0",
            )}
          />
          <span
            style={
              open ? { transitionDelay: `calc(var(--duration-stagger) * ${index})` } : undefined
            }
            className={cx(
              "relative min-w-0 truncate transition-[opacity,translate] duration-slow ease-out",
              heading.level === 3 && "pl-3",
              open ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0",
            )}
          >
            {heading.text}
          </span>
        </a>
      ))}
    </nav>
  );
}
