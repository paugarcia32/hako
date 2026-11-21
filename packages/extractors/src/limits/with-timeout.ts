// Rejects with what `onTimeout` returns when `work` takes longer than `ms`. `onTimeout` must also
// stop the work: a race alone would leave it running and holding the engine. Stopping often makes
// the work fail too; once the deadline has passed, its outcome is ignored, so the caller always
// gets the timeout error.
export async function withTimeout<T>(
  work: Promise<T>,
  ms: number,
  onTimeout: () => Error | Promise<Error>,
): Promise<T> {
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true;
      Promise.resolve().then(onTimeout).then(reject, reject);
    }, ms);
  });
  const late = new Promise<never>(() => {});
  const guarded = work.then(
    (value) => (timedOut ? late : value),
    (err: unknown) => (timedOut ? late : Promise.reject(err)),
  );
  try {
    return await Promise.race([guarded, limit]);
  } finally {
    clearTimeout(timer);
  }
}
