import type { ThemeChoice } from "./theme-choice.js";

export type ThemeState = { choice: ThemeChoice; setChoice(choice: ThemeChoice): void };
