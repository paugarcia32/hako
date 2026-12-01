# design-sync notes: @hako/ui → Design System artifact "Hako UI"

Target: the Design System artifact https://claude.ai/code/artifact/a24ea993-9768-4a1a-849f-499ea1219d1b (recorded in `.design-sync/artifact.json`). The design system moved there from claude.ai/design project `9232bc0a-…` (still in config.json as `projectId`, only as history). On 2026-12-01 the first sync to the artifact gave it the Claude layout (`components/<Name>/README.md` + `preview.html`, `components/bundle.*`, `tokens.*`) and removed the old claude.ai/design files; `assets/notes/*`, `migration-map.json` and the page's `manifest.json` were left as the move wrote them.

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

- All 51 components have authored previews in `.design-sync/previews/` (35 from the first sync, 16 added 2026-12-01, ported from `apps/web/src/pages/ui-gallery-page.tsx`, the `/dev/ui` gallery: the best composition source in the repo).
- Row and banner components (`FeedEntryRow`, `TagTableRow`, `TagTableHeader`, `TrashEntryRow`, `JobRow`, `FeedFailingBanner`, `FetchErrorCard`) use `cardMode: column`; `Drawer` opens itself (`open` + noop) in `cardMode: single` 420x520.
- `TypeIcon` types are `link | article | video | pdf | post | file` (no `tweet`/`feed`); an unknown type crashes the preview.
- Overlays that only open on interaction (`Menu`, `Popover`, `Tooltip`) open themselves on mount: Menu via a synthetic Enter keydown on the trigger, Popover via `click()`, Tooltip via `focus()`. They use `cardMode: single` with a viewport.
- `Toast` with a controlled `open` renders blank (only the shadow shows); show toasts through `ToastProvider` + `useToast().show()` instead, inside a `minHeight` wrapper so the fixed viewport has room.
- `Kbd inverse` needs `text-inverse` on its ground; on `bg-inverse` alone the keys are invisible.
- Dialog and Popover autofocus their first focusable, so the Close / FetchIndicator tooltip shows in the capture. That is real behaviour, left as is.
- Every component sits in the single `general` group: the docs in `packages/ui/design/components/*.md` have no `category` frontmatter. Adding `category:` there (Foundations, Actions, Inputs, Navigation, Item parts, Overlays, Feedback, Settings, as in the package README) would group the cards.

## Known render warns

- None after the final pass (render check 51/51 clean).
- `FeedFailingBanner` NotFound: at the card's width the mono URL breaks mid-word; that is the component's own wrapping, graded good.

## Findings for the repo (not sync config)

- `packages/ui/design/components/TypeIcon.md` still lists `tweet` and `feed` types; the component takes `post` and `file`. The agent reads this doc as the TypeIcon usage note.
- 23 components have no doc in `packages/ui/design/components/` (`[DOCS_UNMAPPED]`), so their usage notes are props + preview examples only: ActivityIndicator, ColorPicker, DiscoveredFeedOption, Drawer, FeedEntryRow, FeedFailingBanner, FetchErrorCard, FieldDiff, IconPicker, JobRow, Popover, ProgressBar, ProjectIcon, SearchInput, SettingsSection, Spinner, TabsPanel, TagOriginIcon, TagTableHeader, TagTableRow, ToastProvider, TrashEntryRow, VisuallyHidden.

## Re-sync risks

- `publishConfig.types` in `packages/ui/package.json` is load-bearing for the sync; removing it drops every component.
- The safelist in `tailwind-input.css` is hand-kept; a class named in conventions.md but missing from `_ds_bundle.css` silently renders unstyled in designs. Re-check with grep after edits.
- Native element props (`onClick`, `disabled`, `placeholder`…) are filtered out of the emitted `.d.ts`; conventions.md tells the agent they exist. If the converter starts emitting them, trim that line.
- Previews pin realistic content to the Hako app (feeds, keys, import counts); they drift only if component APIs change. Grades carry forward by preview source, not component source: a changed component API surfaces only as a render-check failure (as TypeIcon did), so read the contact sheets after component changes.
- conventions.md must name artifact paths (`components/bundle.css`, `components/index.d.ts`), not the old claude.ai/design ones; `artifact-layout.mjs` prints `[README_STALE_PATH]` if it drifts.
- The JetBrains Mono `.woff` files are not published (the artifact keeps `.woff2` only); harmless.
