---
name: logging
description: How Hako logs: pino, levels, structured fields, request and job IDs, and what must never be logged. Use when adding log lines, writing a new route, service or job, or debugging from logs.
---

# Logging

## Setup

- **pino**, one root logger created in `apps/server/src/container.ts` from config (`HAKO_LOG_LEVEL`, default `info`).
- Production: JSON lines on stdout (Docker collects them). Dev: `pino-pretty`.
- **Never use `console.*`** (Biome `noConsole` is on). Code receives a logger; it doesn't import a global one.

## Context: always use a child logger

- **HTTP**: a middleware creates `c.var.log = root.child({ requestId })` and sets `X-Request-Id` on the response (reusing an incoming one if present). It writes **one** line per request at the end: `method`, `path`, `status`, `durationMs`, `actor` kind.
- **Jobs**: the runner creates `root.child({ jobId, jobType, attempt })` and passes it to the handler.
- **Services**: receive `log` as a dependency; when called from a route or job, pass the child logger so the IDs flow through.

## Levels

| Level   | Use for                                | Example                                                   |
| ------- | -------------------------------------- | --------------------------------------------------------- |
| `fatal` | The process is going to exit           | DB can't be opened at startup                             |
| `error` | Unexpected failure that needs a fix    | Unhandled error in a route (logged by the error handler)  |
| `warn`  | Something wrong but handled            | Fetch failed after all retries; slow query                |
| `info`  | Meaningful business events, low volume | Server started, item saved, API key created, login failed |
| `debug` | Detail useful when diagnosing          | Extracted 14 chunks; job claimed                          |
| `trace` | Very noisy detail                      | Off unless hunting a bug                                  |

If a line would appear more than a few times per user action at `info`, it belongs in `debug`.

## Format

Fields first, then a **constant message** (so logs can be grouped and searched):

```ts
log.info({ itemId, type: item.type }, "item saved");
log.warn({ itemId, url, err }, "fetch failed"); // `err` key → pino serializes stack + cause
```

- Not: `log.info(\`item ${itemId} saved with type ${type}\`)`.
- Use consistent field names: `itemId`, `projectId`, `jobId`, `requestId`, `url`, `durationMs`, `err`.
- Pass errors under the `err` key, never as a string.

## Never log

- Passwords, password hashes, session tokens, API keys (even partially), the auth secret, `Authorization` / `Cookie` headers. Configure pino `redact` for these paths as a safety net, but don't rely on it.
- Saved content: page markdown, notes, transcripts. Log IDs and sizes (`contentLength`), not content.
- Full request or response bodies.

URLs of saved items are fine at `info` (it's a single-user app and they're needed to debug fetching).

## Errors and logs

Log an error **once, at the boundary** that handles it (HTTP error handler, job runner). Code in between adds context to the error (`cause`, `details`) instead of logging it. See the `error-handling` skill.

## Tests

Tests use a silent logger (`level: "silent"`) by default. When a test checks that something is logged (e.g. a secret is not), use a pino destination that captures lines into an array.
