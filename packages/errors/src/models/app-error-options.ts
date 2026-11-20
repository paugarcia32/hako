export type AppErrorOptions = ErrorOptions & {
  retryable?: boolean;
  // Fields of `details` that are safe to show to the user (e.g. on a failed background job).
  publicFields?: readonly string[];
};
