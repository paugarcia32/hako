---
name: testing
description: How Hako is tested with Vitest: what to test in each layer, real SQLite instead of mocks, fixtures instead of network, naming and structure. Use when writing or changing code with behaviour, fixing a bug, or adding a test.
---

# Testing

## Principles

- **Behaviour changes come with tests.** A bug fix starts with a test that fails, then the fix.
- **Test through public interfaces** (a service's methods, an HTTP route), not private helpers.
- **Real SQLite, no DB mocks.** A temp DB per test is fast and catches real SQL, FTS and migration problems.
- **No network.** External pages, transcripts and PDFs come from fixtures in the repo.
- **Deterministic.** Inject the clock and ID generator; no `sleep`, no reliance on test order.

## What to test in each layer

| Layer              | Test type         | How                                                                                                        |
| ------------------ | ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `schemas`, `query` | Unit              | Pure functions, many small cases (table-driven with `it.each`)                                             |
| `db`               | Integration       | Temp DB: migrations apply, constraints, cascades, FTS triggers                                             |
| `core` services    | Integration       | Real repositories on a temp DB; fake `enqueue`, fixed clock. Cover rules and every expected error          |
| `extractors`       | Unit              | HTML/JSON fixtures in `__fixtures__/` → expected markdown and chunks                                       |
| `apps/server`      | API               | `app.request()` on a test container: status codes, error shape, auth levels. Not re-testing business rules |
| `apps/web`         | Component (later) | Only for logic-heavy components; no snapshot tests                                                         |

## Structure

- Test files next to the code: `item-service.ts` → `item-service.test.ts`.
- Fixtures in `__fixtures__/` next to the tests that use them.
- Shared helpers in `packages/<pkg>/src/testing/` (e.g. `createTestDb()`, `createTestContainer()`, factories like `makeItem()`).
- One `describe` per unit, `it` sentences that read as behaviour:

```ts
describe("itemService.create", () => {
  it("returns the existing item when the URL was already saved", async () => {
    const { services, actor } = await createTestContainer();
    const first = await services.items.create(actor, { url: "https://example.com/a?utm_source=x" });
    const second = await services.items.create(actor, { url: "https://example.com/a" });
    expect(second.id).toBe(first.id);
  });

  it("throws NotFoundError for an unknown project", async () => {
    /* … */
  });
});
```

## Arrange, act, assert

- Build the data each test needs in the test (via factories); don't share mutable fixtures between tests.
- One behaviour per test. Several `expect`s are fine if they check the same behaviour.
- Assert on outcomes (returned value, DB state, response), not on which internal functions were called.

## Mocks

Only mock what is outside the process or non-deterministic: network (`fetch`), clock, random IDs. Prefer passing a fake implementation through the dependencies over `vi.mock` on modules.

## Running

- `pnpm test` — everything, must pass before a commit.
- `pnpm --filter @hako/core test -- --watch` — one package while working.
- Coverage is informative, not a target; untested error paths are what matters.
