---
name: ui
description: How to build Hako's web and extension UI with @hako/ui and the design tokens. Use before adding or changing a screen, a component, styles, icons, colors, spacing, keyboard shortcuts or command-palette entries.
---

# UI

## Read first

1. `packages/ui/design/README.md`: the design system's usage guide (which token for what, states, content rules). The component guidelines are in `packages/ui/design/components/<Name>.md`.
2. `packages/ui/README.md`: the Tailwind class names the tokens become, and the component list.
3. The matching screen in `docs/design/screens/` when one exists (index in its `README.md`): look at the `-light`/`-dark` `.webp`, then read the `.html` mockup for exact spacing, copy, states and example data. Match its layout, spacing and type, but build it with `@hako/ui` and token classes; never copy the mockup's inline styles or `hk-*` classes.
4. When the work involves an interaction (hover, selection, opening or closing something, reordering, archiving, uploading, loading, confirming, counts that change), read `docs/design/motion/README.md` and the matching pattern spec (`<nn>-<pattern>.md`). Build the shared blocks it lists once in `@hako/ui` and reuse them; open the `.html` prototype only when the spec leaves a question.

## Rules

- **Tokens only.** No hex colors, no arbitrary sizes or radii (`#…`, `rounded-[10px]`, `text-[15px]`). Use the token classes (`bg-surface`, `text-tertiary`, `border-strong`, `rounded-lg`, `text-sm-medium`, `h-row-height`…). If no token fits, add one to `packages/ui/design/tokens.json` and run `pnpm --filter @hako/ui tokens`; never edit `tokens.css` by hand. `pnpm lint` fails on hex colors, Tailwind default-palette classes (`stone-`, `gray-`, `zinc-`, `slate-`, `neutral-`…) and `black`/`white` color utilities in `apps/web` and `packages/ui`; the default palette isn't even loaded.
- **Icons only through `Icon`** with the design system's names (`inbox`, `article`, `agent`…) and sizes (`nav` 14, `button` 16, `card` 20). New name → add it to `IconName` and `icon-glyphs.ts` (free Hugeicons stroke-rounded only).
- **Reuse `@hako/ui` before writing a component.** `ui` stays presentational: plain props, no data fetching, no `sdk` or `schemas`. Components that know the item shape (`ItemRow`, `ItemCard`, `ItemDetail`) live in `apps/web`, built from `ui` parts.
- **Accessible primitives**: Radix (`radix-ui`) for dialogs, menus, popovers, tooltips, tabs, selects, switches, checkboxes and toasts; `cmdk` for the palette. Don't hand-roll focus traps or menus.
- **Keyboard**: register shortcuts with `useShortcut(keys, label, run)` and palette entries with `useCommand(...)` from `apps/web/src/lib/app-context.ts`. Never add your own `keydown` listener for a global shortcut. Two shortcuts on the same keys throw `ShortcutConflictError`.
- **Copy**: sentence case, verb-first buttons, past-tense confirmations with the number ("Archived 12 items"), `…` for in-progress and for commands that open a dialog.

## Check before you're done

- Both themes: switch with the palette (`⌘K` → "Dark theme") or open `/dev/ui` (dev builds only), which renders every component in light and dark side by side.
- Keyboard: tab through the screen and see the focus ring on every control; Esc closes overlays.
- Reduced motion: durations collapse to 0; spinners keep turning slowly.
- Motion: timings use the duration tokens only (`duration-slow` only for moves across the screen, `duration-stagger` only as a delay step), and the result matches the spec in `docs/design/motion/`.
