# @hako/ui

Design tokens, fonts, icons and the base components shared by the web app and the browser extension. Presentational only: plain props, no data fetching, no `sdk`, no `schemas`.

- `design/tokens.json`, `design/README.md`, `design/components/*.md`: copied from the Hako design system in Claude Design. The README is the usage guide.
- `scripts/build-tokens.ts` turns `tokens.json` into `src/styles/tokens.css` (committed). Run `pnpm --filter @hako/ui tokens` after changing tokens; `pnpm dev` and `pnpm build` run it too.

## Using it

```css
/* the app's stylesheet */
@import "tailwindcss";
@import "@hako/ui/styles.css";
```

The stylesheet brings Inter (variable) and JetBrains Mono 400 from `@fontsource`, bundled by Vite: no request leaves the server. Themes follow `data-theme="light" | "dark"` on `<html>`, or `prefers-color-scheme` when it's absent. Tailwind's `dark:` variant follows the same rule.

The `touch:` variant applies on touch screens (`pointer: coarse`): use it for what hover can't reach there, like hiding keyboard hints.

The `standalone:` variant applies in the installed app (`display-mode: standalone`). `pt-safe`, `pb-safe` and `mb-safe` add the device's safe-area insets (notch, gesture bar) for anything pinned to the top or bottom edge.

## Entry points without the DOM

- `@hako/ui/format`: display text shared by every client (`formatRowDate`, `domainOf`, `formatCount`, `itemReadingTime`, `oidcErrorText`…).
- `@hako/ui/native`: what React Native can use. `src/native/design-tokens.ts` is generated with `tokens.css` (`nativeColors.light|dark`, `nativeSpacing`, `nativeRadius`, `nativeTypeStyles`… as plain numbers and colors, aliases resolved), plus `iconGlyphs` and `itemTypeLook`.

## Class names

| Tokens | Classes |
| --- | --- |
| `bg-app`, `bg-surface`, `bg-hover`, `bg-raised`, `bg-inverse` | `bg-app`, `bg-surface`, `bg-hover`, `bg-raised`, `bg-inverse` |
| `text-primary`, `text-secondary`, `text-tertiary`, `text-faint`, `text-inverse` | `text-primary`, `text-secondary`, `text-tertiary`, `text-faint`, `text-inverse` |
| `border`, `border-strong`, `border-control` | `border-default` (also the default color of a plain `border`), `border-strong`, `border-control` |
| every other color (`accent`, `accent-hover`, `accent-soft`, `on-accent`, `focus-ring`, `success`, `warning`, `danger`, `agent`, `overlay`, `knob`, `project-*`, `accent-*`) | the usual color utilities: `bg-accent`, `text-on-accent`, `text-danger`, `ring-focus-ring`, `bg-overlay`… |
| type styles `text-xl`, `text-base(-medium)`, `text-sm(-medium)`, `text-xs(-medium)` | same names; each sets size, line height, weight and `-0.15px` tracking |
| reading styles `reader-h1`, `reader-h2`, `reader-body`, `mono-xs` | `text-reader-h1`, `text-reader-h2`, `text-reader-body`, `font-mono text-mono-xs`; the `.reader` class styles extracted content (16px / 1.65, 68ch, headings 20/18, links, code, quotes) |
| `space-1` … `space-12` | Tailwind's spacing scale is 4px, so `p-1` = `space-1`, `gap-3` = `space-3`, `p-12` = `space-12` |
| `row-height`, `control-md`, `control-sm`, `sidebar-width`, `top-bar-height`, `panel-width`, `reader-measure`, `icon-nav`, `icon-button`, `icon-card` | `h-row-height`, `h-control-md`, `w-sidebar-width`, `w-panel-width`, `max-w-reader-measure`, `size-icon-nav`… |
| `radius-sm`, `radius-md`, `radius-lg`, `radius-full` | `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full` |
| `shadow-float`, `shadow-dialog` | `shadow-float`, `shadow-dialog` |
| `duration-fast`, `duration-base`, `duration-slow`, `ease-out` | `duration-fast`, `duration-base`, `duration-slow`, `ease-out` |
| `duration-stagger` | delay step only: `var(--duration-stagger)` × the item's index in a `transition-delay`; don't use the `duration-stagger` class |

Every token is also a CSS variable (`var(--bg-surface)`, `var(--space-4)`…).

## Components

| Group | Components |
| --- | --- |
| Foundations | `Icon`, `Kbd`, `Spinner`, `VisuallyHidden` |
| Actions | `Button` (+ `buttonClassName` for links), `IconButton` |
| Inputs | `Input`, `SearchInput`, `Textarea`, `Select`, `Checkbox`, `Switch` |
| Navigation | `SidebarItem`, `SidebarSection`, `SegmentedControl`, `Tabs` / `TabsPanel` |
| Item parts | `TagChip`, `ProjectBadge`, `StatusPill`, `TypeIcon`, `FetchIndicator`, `OriginMarker` |
| Overlays | `Menu`, `Dialog`, `Drawer`, `Popover`, `SidePanel`, `Tooltip`, `Toast` / `ToastProvider` / `useToast`, `CommandPalette` |
| Feedback | `EmptyState`, `Skeleton` |
| Settings | `SettingsRow`, `SettingsSection` |

`SidebarItem asChild` wraps a router link: `<SidebarItem asChild icon="inbox" label="Inbox"><Link to="/" /></SidebarItem>`. The link's `aria-current="page"` turns on the active style.

See every component in both themes at `/dev/ui` in the web app (dev builds only).
