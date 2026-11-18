import type { SaveOutcome } from "./save-outcome.js";

export type PopupState = { kind: "saving" } | SaveOutcome;
