export class HakoApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
    // What the server sent along with the code, e.g. the existing tag on `tag_exists`.
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "HakoApiError";
  }
}
