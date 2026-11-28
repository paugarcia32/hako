---
name: code-style
description: Hako's code style rules for types, models/DTOs, any/unknown/null and comments. Use whenever writing or reviewing TypeScript, declaring a type or interface, adding a comment, or deciding where a DTO or model goes.
---

# Code style

## Types live in models folders

Every named `type` or `interface` is declared in a models folder and imported from there. Routes, services, repositories, middleware, React components and helpers **never** declare types.

| What                                                        | Where                                                                           | Example                         |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------- |
| API DTOs (request/response bodies, query params)            | `packages/schemas/src/<domain>/` as a zod schema + `z.infer` with the same name | `HealthResponse`                |
| Domain models (`Item`, `Actor`…)                            | `packages/core/src/<domain>/models/`                                            | `core/src/items/models/item.ts` |
| Tables                                                      | `packages/db/src/schema/` (Drizzle)                                             | `items`                         |
| Persistence types (`Db`, row types)                         | `packages/db/src/models/`                                                       | `Db`                            |
| Server-only types (config, Hono env, error body, container) | `apps/server/src/models/`                                                       | `Config`, `AppEnv`              |
| Web UI state                                                | `apps/web/src/models/`                                                          | `HealthState`                   |

- One model per file, file named after it in kebab-case (`error-body.ts` → `ErrorBody`).
- The web app never writes its own copy of an API type: it imports the DTO from `@hako/schemas` and parses responses with it.
- A DTO is a zod schema and its inferred type share one name:

  ```ts
  export const HealthResponse = z.object({ status: z.literal("ok"), version: z.string() });
  export type HealthResponse = z.infer<typeof HealthResponse>;
  ```
- Prefer `type` over `interface`.
- Exception: a React component's `Props` type may sit next to the component.
- Tiny inline types inside a single expression (`as const`, generics) are fine; anything with a name goes to models.

## `any`, `unknown`, `null`

- **`any`: never.** Biome `noExplicitAny` is an error.
- **`unknown`: only at boundaries** where the type really is unknown: `catch (err)`, data from outside before zod parses it, `AppError.details`. Narrow or parse it immediately; never pass `unknown` into `core`.
- **`null`: not in our types.** Absence is `undefined` / optional properties. The only `null`s are nullable DB columns, and the repository converts them to `undefined` before returning.
- No `as` casts to silence the compiler. Parse with zod instead (`HealthResponse.parse(json)`).

## Reuse: one owner for each piece of logic

- Before writing a helper, search for it (by name and by the logic it does). If it exists, import it.
- Logic needed in two places goes to the layer that owns it, and both callers import it. Examples already in the code: `notFound(resource, id)` in `@hako/errors` (not a local `feedNotFound`, `itemNotFound`…), and `flagFilters` in `@hako/query` (the `no:project` / `is:…` syntax lives in one table).
- A local function that only forwards to a shared one is noise: call the shared function directly.
- The same `switch` on a union copied into several files means the union needs one owner with a table. Lookups by code or kind use a `Map` or a `Record` typed with `satisfies`, not a `switch` repeated per file. A `switch` inside one function is fine.
- Abstract on the second real repetition, not on a guess. Don't add a factory, strategy or base class without a concrete second user; prefer plain functions and data tables to classes and inheritance.

## Comments

- **None by default.** Clear names, small functions and types say _what_ the code does.
- Allowed, one short line each:
  - a **why** without which someone would "simplify" the code and break it: a planner trick (unary `+`, a literal for a partial index, GLOB not LIKE), an order that matters, a deliberate exception to an obvious rule, a security constraint;
  - a **contract** the caller can't see from the signature and would get wrong ("runs in the transaction that fails the job");
  - what the name can't say: an example of the output or input (`// "today, 11:36", "yesterday, 11:36", "Nov 12, 11:36".`), the shape of a map (`// guid → entry id`), what a value means (`// "user" or "apiKey:<id>"`);
  - in `schemas`, a field's presence condition a client would get wrong ("only while `fetchStatus` is `pending`");
  - `TODO(<topic>)` for work deferred to another plan, and tool directives (`biome-ignore`, `@ts-expect-error`).
- Not allowed:
  - restating the name or type, or narrating what the next lines do;
  - "absent for X" on an optional field when X is obvious from its name;
  - history and measurements ("used to", "took 40 ms"): they go in `docs/decisions.md`;
  - multi-line explanations: rationale goes in `docs/`, the code keeps at most one line;
  - JSDoc that repeats the signature, commented-out code, section banners.
- Before finishing a change, read the added `//` lines in the diff and delete each one the names or the docs already explain.
