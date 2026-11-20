import type { LimitedReason } from "./limited-reason.js";

export type PageAssessment = { ok: true } | { ok: false; reason: LimitedReason };
