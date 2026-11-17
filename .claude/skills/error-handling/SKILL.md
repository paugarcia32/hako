---
name: error-handling
description: How Hako throws, propagates, maps and reports errors. Use when writing code that can fail (services, routes, jobs, external fetches, validation) or when touching the error handler or error responses.
---

# Error handling

## Two kinds of errors

| Kind                                                | Examples                                                          | How                                                                             |
| --------------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Expected** — the caller can do something about it | item not found, invalid input, duplicate name, missing permission | Throw an `AppError` subclass. Becomes a 4xx. Logged at `info`/`warn`, no stack. |
| **Unexpected** — a bug or an outage                 | null deref, DB locked, disk full                                  | Let it propagate. Becomes a 500. Logged once at `error` with stack.             |

## The classes (`@hako/core/errors`)

```ts
export class AppError extends Error {
  constructor(
    readonly code: string, // stable, machine-readable: "item_not_found"
    message: string, // human-readable, safe to show to the user
    readonly details?: unknown, // e.g. zod issues
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}
export class ValidationError extends AppError {} // 400
export class UnauthorizedError extends AppError {} // 401
export class ForbiddenError extends AppError {} // 403
export class NotFoundError extends AppError {} // 404
export class ConflictError extends AppError {} // 409
export class ExternalError extends AppError {} // 502 — a site/service we depend on failed
```

`core` knows nothing about HTTP status codes; the mapping lives only in `apps/server`.

## Rules

- **Throw, don't return.** No `{ ok: false }` objects or `null` meaning "error" across layers. (Repositories returning `undefined` for "not found" is fine; the service turns it into `NotFoundError`.)
- **Never swallow.** An empty `catch {}` or `catch (e) { log(e) }` that continues is a bug. Catch only to:
  1. add context and rethrow: `throw new ExternalError("fetch_failed", "Could not fetch the page", { url }, { cause: err })`
  2. recover meaningfully (fallback value) — and leave a comment saying why;
  3. at a boundary (HTTP handler, job runner) — already done globally.
- **Always keep `cause`** when wrapping, so the original stack reaches the logs.
- **Don't log and rethrow.** The boundary logs it once. Logging at each level produces duplicates.
- **Stable codes.** `code` is part of the API contract (clients switch on it). Use `snake_case`, never change an existing one.
- **Validate at the edges** with zod and convert failures to `ValidationError` with the issues in `details`. Do not re-validate inside `core`.

## HTTP boundary (`apps/server`)

One global `app.onError`:

- `AppError` → mapped status, body `{ error: { code, message, details?, requestId } }`.
- Anything else → 500, body `{ error: { code: "internal_error", message: "Something went wrong", requestId } }`. Never send stack traces, SQL or internal messages to the client.
- Unknown routes → 404 with the same shape.

## Job boundary

The job runner catches everything a handler throws:

- Records `last_error` (message + code) on the job, retries with backoff while attempts remain.
- An `AppError` that cannot succeed on retry (e.g. `ValidationError`, `NotFoundError`) fails the job immediately, without retries.
- After the last attempt, the job handler's domain state is updated (e.g. item `fetch_status = failed`) so the UI can show it.

## Process level

`unhandledRejection` and `uncaughtException` are logged at `fatal` and the process exits non-zero; Docker restarts it. Don't try to keep running in an unknown state.

## Tests

For each service, test the expected errors explicitly:

```ts
await expect(service.get(actor, "missing")).rejects.toBeInstanceOf(NotFoundError);
```

For the server, test that the response has the right status and `error.code`.
