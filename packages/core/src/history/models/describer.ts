import type { OperationChange } from "@hako/schemas";
import type { DescribeContext } from "./describe-context.js";

export type Describer = (ctx: DescribeContext) => OperationChange[];
