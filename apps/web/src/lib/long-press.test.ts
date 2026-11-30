import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLongPress } from "./long-press.js";

describe("createLongPress", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function press() {
    const onLongPress = vi.fn();
    return {
      onLongPress,
      gesture: createLongPress({ delayMs: 500, tolerancePx: 10, onLongPress }),
    };
  }

  it("fires after the delay and swallows the click that follows once", () => {
    const { onLongPress, gesture } = press();

    gesture.start(100, 100);
    vi.advanceTimersByTime(499);
    expect(onLongPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);

    expect(onLongPress).toHaveBeenCalledTimes(1);
    expect(gesture.takeFired()).toBe(true);
    expect(gesture.takeFired()).toBe(false);
  });

  it("does nothing for a short tap", () => {
    const { onLongPress, gesture } = press();

    gesture.start(100, 100);
    vi.advanceTimersByTime(200);
    gesture.cancel();
    vi.advanceTimersByTime(1000);

    expect(onLongPress).not.toHaveBeenCalled();
    expect(gesture.takeFired()).toBe(false);
  });

  it("cancels when the finger moves past the tolerance, as when scrolling", () => {
    const { onLongPress, gesture } = press();

    gesture.start(100, 100);
    gesture.move(104, 106);
    gesture.move(100, 120);
    vi.advanceTimersByTime(1000);

    expect(onLongPress).not.toHaveBeenCalled();
  });

  it("keeps waiting while the finger stays within the tolerance", () => {
    const { onLongPress, gesture } = press();

    gesture.start(100, 100);
    gesture.move(106, 106);
    vi.advanceTimersByTime(500);

    expect(onLongPress).toHaveBeenCalledTimes(1);
  });

  it("starts over on a new press", () => {
    const { onLongPress, gesture } = press();

    gesture.start(100, 100);
    vi.advanceTimersByTime(300);
    gesture.start(0, 0);
    vi.advanceTimersByTime(300);
    expect(onLongPress).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);

    expect(onLongPress).toHaveBeenCalledTimes(1);
  });
});
