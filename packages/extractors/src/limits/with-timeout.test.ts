import { describe, expect, it, vi } from "vitest";
import { withTimeout } from "./with-timeout.js";

describe("withTimeout", () => {
  it("returns the result of work that finishes in time", async () => {
    const onTimeout = vi.fn(() => new Error("late"));
    await expect(withTimeout(Promise.resolve(7), 1000, onTimeout)).resolves.toBe(7);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it("stops work that takes too long and rejects with the timeout error", async () => {
    const stopped = vi.fn();
    const never = new Promise<number>(() => {});
    await expect(
      withTimeout(never, 5, () => {
        stopped();
        return new Error("too slow");
      }),
    ).rejects.toThrow("too slow");
    expect(stopped).toHaveBeenCalledOnce();
  });

  it("rejects with the timeout error even when stopping makes the work fail first", async () => {
    let fail: (err: Error) => void = () => {};
    const work = new Promise<number>((_, reject) => {
      fail = reject;
    });
    const result = withTimeout(work, 5, async () => {
      fail(new Error("worker terminated"));
      await new Promise((resolve) => setTimeout(resolve, 5));
      return new Error("too slow");
    });
    await expect(result).rejects.toThrow("too slow");
  });
});
