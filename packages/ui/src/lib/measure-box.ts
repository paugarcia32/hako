// Where `item` sits inside `container`, counting the container's scroll, for an absolute highlight.
// Divides out any scale on the container, so a dialog still settling from 0.98 measures true.
export function measureBox(container: HTMLElement, item: Element) {
  const outer = container.getBoundingClientRect();
  const inner = item.getBoundingClientRect();
  const scale = container.offsetWidth > 0 ? outer.width / container.offsetWidth : 1;
  return {
    x: (inner.left - outer.left) / scale + container.scrollLeft,
    y: (inner.top - outer.top) / scale + container.scrollTop,
    width: inner.width / scale,
    height: inner.height / scale,
  };
}
