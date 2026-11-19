import type { SmartViewRecord } from "@hako/db";
import type { BrokenRef } from "@hako/schemas";

export type SmartViewDetails = SmartViewRecord & { brokenRefs: BrokenRef[] };
