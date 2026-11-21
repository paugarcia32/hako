import { type RefObject, useEffect } from "react";
import { findTextBlock } from "./find-text-block.js";

const blockSelector = [
  ".reader :is(p, li, blockquote, h1, h2, h3, h4, h5, h6, td, pre)",
  'section[aria-label="Transcript"] :is(p, h3)',
].join(", ");
const highlightClasses = ["rounded-sm", "transition-colors", "duration-base", "bg-accent-soft"];
const highlightMs = 1600;
const giveUpMs = 4000;

function blocksIn(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(blockSelector)].filter(
    (block) => !block.querySelector(blockSelector),
  );
}

function highlight(block: HTMLElement) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  block.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  block.classList.add(...highlightClasses);
  window.setTimeout(() => block.classList.remove("bg-accent-soft"), highlightMs);
  window.setTimeout(() => block.classList.remove(...highlightClasses), highlightMs + 600);
}

// Scrolls to and briefly highlights the first block of the rendered content holding `passage`.
// Notes load after the item, so it keeps looking while the content changes.
export function useFindPassage(root: RefObject<HTMLElement | null>, passage: string | undefined) {
  useEffect(() => {
    const element = root.current;
    if (!element || !passage) return;

    function locate(): boolean {
      if (!element || !passage) return true;
      const blocks = blocksIn(element);
      const index = findTextBlock(
        blocks.map((block) => block.textContent ?? ""),
        passage,
      );
      const block = index === undefined ? undefined : blocks[index];
      if (!block) return false;
      highlight(block);
      return true;
    }

    if (locate()) return;
    const observer = new MutationObserver(() => {
      if (locate()) observer.disconnect();
    });
    observer.observe(element, { childList: true, subtree: true });
    const timer = window.setTimeout(() => observer.disconnect(), giveUpMs);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [root, passage]);
}
