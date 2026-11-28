// `onTimeout` must also stop the work: a race alone would leave it running and holding the engine.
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
