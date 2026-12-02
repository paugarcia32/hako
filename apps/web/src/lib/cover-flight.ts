// The board card's preview flies to the panel cover and back (motion 03). A fixed clone of the image
// moves between the two spots, while the real cover waits hidden until it lands.

function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function reducedMotion(): boolean {
  return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const cardCover = (itemId: string) =>
  document.querySelector<HTMLImageElement>(
    `[data-flip-id="${CSS.escape(itemId)}"] [data-card-cover]`,
  );
const panelCover = () => document.querySelector<HTMLImageElement>("[data-item-panel] [data-cover]");

// The panel renders a frame or two later, once its detail has loaded; give up after `limit` ms.
async function waitFor<T>(find: () => T | null, limit: number): Promise<T | null> {
  const start = performance.now();
  for (;;) {
    const found = find();
    if (found || performance.now() - start > limit) return found;
    await new Promise((resolve) => setTimeout(resolve, 16));
  }
}

// Where an element lands once the panel's own slide and rise have finished.
function restingRect(el: Element): DOMRect {
  const rect = el.getBoundingClientRect();
  let x = 0;
  let y = 0;
  for (let node: Element | null = el; node; node = node.parentElement) {
    const transform = getComputedStyle(node).transform;
    if (transform === "none") continue;
    const matrix = new DOMMatrix(transform);
    x += matrix.m41;
    y += matrix.m42;
  }
  return new DOMRect(rect.left - x, rect.top - y, rect.width, rect.height);
}

function frame(rect: DOMRect, radius: string): Keyframe {
  return {
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: radius,
  };
}

async function fly(src: string, from: DOMRect, fromRadius: string, target: HTMLImageElement) {
  const clone = document.createElement("img");
  clone.src = src;
  clone.alt = "";
  clone.setAttribute("aria-hidden", "true");
  Object.assign(clone.style, {
    position: "fixed",
    zIndex: "60",
    objectFit: "cover",
    pointerEvents: "none",
    ...frame(from, fromRadius),
  });
  document.body.append(clone);
  target.style.opacity = "0";
  const to = restingRect(target);
  try {
    await clone.animate(
      [frame(from, fromRadius), frame(to, getComputedStyle(target).borderRadius)],
      {
        duration: Number.parseFloat(token("--duration-slow")),
        easing: token("--ease-out"),
      },
    ).finished;
  } finally {
    target.style.opacity = "";
    clone.remove();
  }
}

// Call right before the panel opens: the card is measured where it is now.
export function flyCardToPanel(itemId: string): void {
  const card = cardCover(itemId);
  if (!card || reducedMotion()) return;
  const from = card.getBoundingClientRect();
  const radius = getComputedStyle(card).borderRadius;
  const src = card.currentSrc || card.src;
  void waitFor(panelCover, 600).then((cover) => {
    if (cover) void fly(src, from, radius, cover);
  });
}

// Call right before the panel closes; focus goes back to the card that opened it.
export function flyPanelToCard(itemId: string): void {
  const cover = panelCover();
  const from = cover?.getBoundingClientRect();
  const radius = cover ? getComputedStyle(cover).borderRadius : "";
  const src = cover ? cover.currentSrc || cover.src : "";
  void waitFor(() => (panelCover() ? null : cardCover(itemId)), 600).then((card) => {
    document.querySelector<HTMLElement>(`[data-flip-id="${CSS.escape(itemId)}"] a`)?.focus();
    if (card && from && !reducedMotion()) void fly(src, from, radius, card);
  });
}
