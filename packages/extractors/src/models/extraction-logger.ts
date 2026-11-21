// The slice of the app's pino logger the extractors use; never pass content to it.
export type ExtractionLogger = {
  debug(fields: Record<string, string | number>, message: string): void;
};
