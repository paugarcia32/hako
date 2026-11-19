import { describe, expect, it } from "vitest";
import { createOperationStack } from "./operation-stack.js";

const op = (n: number) => ({ id: `op-${n}`, label: `Change ${n}` });

describe("operation stack", () => {
  it("pops the newest operation first and keeps the last 20", () => {
    const stack = createOperationStack();
    for (let n = 1; n <= 25; n++) stack.push(op(n));

    expect(stack.size()).toBe(20);
    expect(stack.pop()).toEqual(op(25));
    expect(stack.pop()).toEqual(op(24));
  });

  it("forgets an operation undone from its toast", () => {
    const stack = createOperationStack();
    stack.push(op(1));
    stack.push(op(2));

    stack.remove("op-2");

    expect(stack.pop()).toEqual(op(1));
    expect(stack.pop()).toBeUndefined();
  });
});
