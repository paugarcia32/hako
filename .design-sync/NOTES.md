# design-sync notes: @hako/ui → Claude Design "Hako UI"

Project: https://claude.ai/design/p/9232bc0a-4c35-4eef-a78a-2d3c97672c8b (pinned in config.json).

## How this package builds for the sync

- `@hako/ui` ships source only (`exports` → `src/index.ts`) and no compiled CSS: the apps compile Tailwind 4 themselves. The sync needs three generated inputs, all from `cfg.buildCmd` (run it from the repo root before the converter):
  1. `pnpm --filter @hako/ui tokens` regenerates `src/styles/tokens.css`.
  2. `tsc -p .design-sync/tsconfig.dts.json` emits declarations to `packages/ui/build/ts` (gitignored). `packages/ui/package.json` has `publishConfig.types` pointing there; that is how the converter finds the `.d.ts` tree. Without it: `[ZERO_MATCH]`.
  3. `.ds-sync/node_modules/.bin/tailwindcss -i .design-sync/tailwind-input.css -o packages/ui/.ds-css/hako-ui.css` (gitignored; `cssEntry` must live inside the package). `@tailwindcss/cli@4.3.5` is installed in `.ds-sync/` next to the converter deps; keep it on the repo's Tailwind version (`pnpm-workspace.yaml` catalog).
- `tailwind-input.css` scans `src/` (via base.css), `.design-sync/previews/` and `conventions.md`, plus `@source inline(...)` safelists for the token utilities the design agent is told to use. Adding a class to conventions.md or a preview means re-running step 3.
- Fonts come from `cfg.extraFonts` (the @fontsource CSS files), not from the compiled CSS.
- Converter: `node .ds-sync/package-build.mjs --config .design-sync/config.json --node-modules packages/ui/node_modules --entry packages/ui/src/index.ts --out ./ds-bundle`.
- Windows: Playwright's Chromium lives in `%LOCALAPPDATA%\ms-playwright` (chromium-1255), installed via `npx playwright install chromium` inside `.ds-sync/`.

## Previews

- All 35 components have authored previews in `.design-sync/previews/`.
- Overlays that only open on interaction (`Menu`, `Popover`, `Tooltip`) open themselves on mount: Menu via a synthetic Enter keydown on the trigger, Popover via `click()`, Tooltip via `focus()`. They use `cardMode: single` with a viewport.
- `Toast` with a controlled `open` renders blank (only the shadow shows); show toasts through `ToastProvider` + `useToast().show()` instead, inside a `minHeight` wrapper so the fixed viewport has room.
- `Kbd inverse` needs `text-inverse` on its ground; on `bg-inverse` alone the keys are invisible.
- Dialog and Popover autofocus their first focusable, so the Close / FetchIndicator tooltip shows in the capture. That is real behaviour, left as is.
- Every component sits in the single `general` group: the docs in `packages/ui/design/components/*.md` have no `category` frontmatter. Adding `category:` there (Foundations, Actions, Inputs, Navigation, Item parts, Overlays, Feedback, Settings, as in the package README) would group the cards.

## Known render warns

- None after the final pass (render check 35/35 clean).

## Re-sync risks

- `publishConfig.types` in `packages/ui/package.json` is load-bearing for the sync; removing it drops every component.
- The safelist in `tailwind-input.css` is hand-kept; a class named in conventions.md but missing from `_ds_bundle.css` silently renders unstyled in designs. Re-check with grep after edits.
- Native element props (`onClick`, `disabled`, `placeholder`…) are filtered out of the emitted `.d.ts`; conventions.md tells the agent they exist. If the converter starts emitting them, trim that line.
- Previews pin realistic content to the Hako app (feeds, keys, import counts); they drift only if component APIs change.
