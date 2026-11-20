// Parsed JSON from a public API; each caller validates it with zod.
export type FetchJson = (url: string) => Promise<unknown>;
