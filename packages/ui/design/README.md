Hako is where saved links, articles, videos, PDFs and feed entries live. It should feel calm, quiet and precise: **a tool, not a feed.** Content first, chrome second. Everything is monochrome except one accent. Hierarchy comes from text color and weight, not from boxes, shadows or color.

The system is deliberately small: seven text styles, one accent, four radii, seven spacing steps. Every token has one job. Before adding a token, check whether text color or weight already solves the problem.

## Content fundamentals

- **Plain and short.** Sentence case everywhere: titles, buttons, menus, settings. No exclamation marks, no emoji, no marketing tone.
- **Verb first** on actions: "Add item", "Retry", "Move to project", "Create key". The label names the result, never "OK" or "Submit".
- **Say what happened, past tense**, with the number: "Saved to Inbox", "Archived 12 items", "Imported 1,204 bookmarks · 37 duplicates skipped".
- **Background work speaks quietly:** "Fetching 3 items…", "Retrying (2 of 3)". Failures give a reason a person understands ("403 Forbidden", "Timed out after 30s") and one next step ("Retry").
- **Address the user as "you"** only when needed ("Added by you"). Agents are always named: "Added by research-bot", never "AI did this".
- **Empty states reward or explain.** An empty Inbox says "Inbox zero" and stops there. Other empty states say how things get there and offer the one action that fills them.
- Use the ellipsis character (…) for in-progress states and commands that open a dialog ("Move to project…"). Middle dot (·) separates meta.

## The organization grammar

An item has four independent properties and an origin. Each one has its own look and they never borrow from each other:

| Property | Question | Component | Look |
| --- | --- | --- | --- |
| Project | What is it for? | `ProjectBadge` | 8px `project-*` color dot + name, no outline |
| Tags | What is it about? | `TagChip` | neutral outline chip, `radius-sm`, never colored |
| Suggested tag | (AI proposal) | `TagChip variant="suggested"` | dashed outline, sparkle, accept / reject |
| Status | What do I do with it? | `StatusPill`, `SegmentedControl` | outline pill with icon + word |
| Type | What is it? (automatic) | `TypeIcon` | `text-tertiary` icon; uppercase label on cards |
| Origin | Who added it? | `OriginMarker` | nothing for the user; `agent` violet robot icon + name for agents |
| Fetch | Is it ready? | `FetchIndicator` | hidden when OK; `warning` spinner while pending; `danger` when failed |

## Color

- Neutrals carry the whole interface. Use `bg-app` for the app ground and the sidebar, `bg-surface` for content, cards, panels and dialogs, `bg-hover` for hovered or focused rows and the active sidebar item, and `border` for dividers.
- Text sits on those grounds in three steps: `text-primary` for titles, `text-secondary` for body and descriptions, `text-tertiary` for meta, counts and placeholders. All three pass WCAG AA (4.5:1) on `bg-app`, `bg-surface` and `bg-hover` in both themes. `text-faint` is for non-text marks only.
- **One accent**, `accent`, used sparingly: the primary button, the focus ring, checked controls, selected rows (`accent-soft`) and links in the reader. Never use it for decoration, icons or section headings. Use one accent element per screen area.
- **The accent is Tinta** (`accent-ink`), a muted pen-ink blue: interactive without shouting. `accent` is an alias, so switching later means re-pointing it to `accent-blue`, `accent-indigo` or `accent-orange` and updating `accent-hover` and `accent-soft` to match. In dark theme the accent turns light, so text on it uses `on-accent`, never literal white.
- Semantic colors `success`, `warning`, `danger` and `agent` go on dots, icons and 12px+ text. Never use them as large fills or card backgrounds. They always come with a word or an icon, never color alone.
- Control boundaries (inputs, checkboxes, the off switch) use `border-control`, which holds 3:1. Decorative lines use `border`, and outline chips and secondary buttons use `border-strong`.
- No gradients, no colored card backgrounds, no tinted sections.

## Typography

- **Inter** (Google Fonts) at 400 and 500. 600 only for `text-xl` page titles and reader headings. UI text carries `-0.15px` tracking.
- UI scale: `text-xs` 12 (meta), `text-sm` 13 (sidebar, rows, buttons, inputs), `text-base` 14 (card titles, settings), `text-xl` 24 (page title). Weight does the rest. A row title is `text-sm-medium` while unread and drops to `text-sm` in `text-secondary` once read.
- **Reading scale** for the reader only: `reader-body` 16px / 1.65 at a max of `reader-measure` (68ch), `reader-h1` 20, `reader-h2` 18, normal tracking.
- **JetBrains Mono** (`mono-xs`, 12px) for URLs in fields and pending rows, keyboard hints, API keys, video timestamps and PDF page markers.

## Spacing and layout

- Use the 4px steps only: `space-1` 4, `space-2` 8, `space-3` 12, `space-4` 16, `space-6` 24, `space-8` 32, `space-12` 48.
- The shell is a sidebar of `sidebar-width` (240) on `bg-app` plus a main area on `bg-surface`. Below `md` the sidebar opens as a `Drawer` from a top bar of `top-bar-height` (48) with the menu, Search and Add item. The page header holds a `text-xl` title, the view switcher, search, sort and filters. Item detail opens as a `SidePanel` of `panel-width` (480) so the list stays visible.
- Keep it dense but breathable. List rows are `row-height` (36). Click targets are never smaller than 24px. Board cards sit in a grid or masonry with `space-4` gaps.
- Settings use a second column of grouped sub-navigation, `Tabs` inside a page, and `SettingsRow` (label and description on the left, control on the right).

## Radius and elevation

- `radius-sm` 6 for tags, inputs, kbd and tooltips. `radius-md` 8 for buttons, sidebar items, menus and row hover. `radius-lg` 12 for cards, panels, dialogs and the palette. `radius-full` for the primary CTA, segmented controls, status pills and switches.
- Almost flat. Cards and panels are separated by `border`, never a shadow. Only floating layers lift: `shadow-float` for menus, toasts and tooltips, and `shadow-dialog` (over `overlay`) for dialogs and the command palette.

## Iconography

- **Hugeicons, stroke-rounded**, at one consistent stroke. Sizes: 14px (`icon-nav`) in navigation, menus and inline with text, 16px (`icon-button`) in buttons and the palette, 20px (`icon-card`) in cards and empty states.
- Icons take the text color: `text-secondary` by default, `text-primary` when active, the semantic color only inside a status (fetch, origin).
- The `Icon` component in this system is a **stand-in set drawn to match Hugeicons**. Its names are the mapping: render the matching Hugeicons glyph in the product. Item types map to `link`, `article`, `video`, `pdf`, `tweet` and `rss` (feed item). Agents use `agent` (robot) and AI suggestions use `sparkle`.
- No emoji, no filled icons, no multi-color icons.

## Motion

- Keep motion short and quiet: `duration-fast` (120ms) for hover and color changes, `duration-base` (180ms) for menus, panels, dialogs and in-place updates, always `ease-out`. No bounce, no big entrances.
- `duration-slow` (280ms) is only for spatial moves across the screen: a board preview flying into the detail panel, the reader contents rail unfolding, cards sliding to new slots. `duration-stagger` (20ms) is a delay step between items that appear in sequence, never a transition length.
- Leaving is faster than arriving: overlays open in `duration-base` and close in `duration-fast`.
- One highlight per list: a single `bg-hover` element slides to the hovered or focused item, and a segmented control's thumb and the tabs' underline slide to the chosen option. Counts that change roll digit by digit. Removed rows fold so the rest close the gap.
- Every interaction pattern has a spec and an interactive prototype in `docs/design/motion/` in the Hako repo.
- When a fetch finishes, the row or card updates in place: title, favicon and image fade in over `duration-base`. Nothing moves or reorders.
- Respect `prefers-reduced-motion`. Transitions collapse to instant, and spinners keep turning but slowly, because they carry state.

## States

- **Hover and keyboard focus** on rows use `bg-hover`. The keyboard cursor (`j`/`k`) adds a 1px `border-strong` inset and reveals the quick actions.
- **Focus visible** is a 2px solid `focus-ring` outline at 2px offset on every interactive element. It holds at least 3:1 on every surface in both themes. Inputs show focus by turning their border `focus-ring`.
- **Selected** rows use `accent-soft` with a checked `accent` checkbox. Selected cards get an `accent` border.
- **Pending** items show the URL in mono `text-tertiary` with a `warning` spinner. **Failed** items show a `danger` alert icon whose tooltip gives the reason. The detail panel shows the reason in full with a Retry button.
- **Disabled** controls drop to 45% opacity and are never the only way to explain why something can't be done.

## Keyboard

Every main action has a shortcut, shown in tooltips, menus and the palette with `Kbd`: `j`/`k` move, `Enter` opens, `e` archives, `r` marks read, `t` tags, `m` moves to a project, `x` selects, `/` searches, `N` adds an item and `⌘K` opens the palette. Pasting a URL anywhere outside a text field saves it and confirms with a `Toast` that offers Undo and Open.
