# Motion

How things move in Hako. Each pattern was prototyped in the Hako Web App canvas in Claude Design (sections 11 to 22) and lives here as two files:

- `<nn>-<pattern>.md`: the spec. Durations, order of phases, states, keyboard and reduced motion. **Build from this.**
- `<nn>-<pattern>.html`: the interactive prototype from Claude Design. Read it when the spec leaves a question open: the `<style>` block has the exact transitions, and the `<script type="text/x-dc">` at the end has the logic and example data. Like the screens, it's a reference, not code to copy: it uses mockup `hk-*` classes, inline styles and hand-rolled handlers. Build with `@hako/ui`, token classes, Radix and `useShortcut`.

The canvas (owner access): https://claude.ai/artifact/5vUSpdHBQqpXnPepZN39Zi

## Rules for every pattern

- **Tokens only.** `duration-fast` (120ms) for hover, color and fades of small things; `duration-base` (180ms) for menus, dialogs, panels, row folds, sliding highlights and rolling numbers; `duration-slow` (280ms) only for spatial moves across the screen; `duration-stagger` (20ms) is a delay step, never a transition length. Always `ease-out`. No bounce, no overshoot.
- **Leaving is faster than arriving.** Overlays close in `duration-fast`, open in `duration-base`.
- **Nothing jumps.** When content changes size (rows folding, results filtering, cards reflowing), animate the change or reserve the space. Buttons whose label swaps keep the width of their longest label.
- **Motion says where things went.** Archived rows fold and the counts that changed roll; a merged tag's target glows; a saved feed entry rolls the Inbox count.
- **Failures never animate.** Errors appear still, with a reason and one next step.
- **Reduced motion**: every transition and animation collapses to instant. Spinners keep turning slowly, because they carry state.

## Shared building blocks

These repeat across patterns. Build each once in `@hako/ui` (with a preview in `.design-sync/previews`) and reuse it:

| Block | Used in | What it does |
| --- | --- | --- |
| Sliding highlight | 01, 02, 07, 11 | One `bg-hover` (or `bg-raised`) element that moves to the hovered, focused or chosen item instead of each item painting its own background. Measures the target's offset and size, transitions `transform` and `width`. |
| Rolling number | 02, 09, 10, 12 | Odometer digits: each digit slides up or down to its new value; only changed digits move; tabular numbers keep the width. Screen readers get the plain number. |
| Row fold | 02, 04, 10, 12 | A row collapses to 0 height and fades (`duration-base`), so the rows below close the gap; unfolds on Undo. |
| FLIP reorder | 04, 06 | Measure positions before a change, apply the inverse offset after it, transition to 0. Used when items change slots (drop, reorder, uploads entering). |
| Swap and drawn check | 09, 12 | Old label/icon fades and scales to 0.8 while the new one comes in from 0.8; a success check draws its stroke in `duration-base`. |

## Patterns

| # | Pattern | Files | Canvas section |
| --- | --- | --- | --- |
| 01 | Reader contents rail (dashes that open into a table of contents) | `01-reader-contents-rail*` | 11 |
| 02 | Sliding hover, rolling counters, archive with Undo | `02-sliding-hover-counters-archive*` | 12 |
| 03 | Board card preview flies into the detail panel | `03-board-card-to-panel*` | 13 |
| 04 | Drop files to upload (board and list) | `04-drop-to-upload*` | 14 |
| 05 | Fetching shimmer | `05-fetching-shimmer*` | 15 |
| 06 | Reorder projects | `06-reorder-projects*` | 16 |
| 07 | Segmented controls and tabs | `07-segmented-controls-and-tabs*` | 17 |
| 08 | Hide sidebar (⌘B) | `08-hide-sidebar*` | 18 |
| 09 | Micro-confirmations (copy, suggested tags, save, mark read) | `09-micro-confirmations*` | 19 |
| 10 | Merge tags | `10-merge-tags*` | 20 |
| 11 | Command palette | `11-command-palette*` | 21 |
| 12 | Inbox zero | `12-inbox-zero*` | 22 |

Plans point here when they build an interaction. When the spec and the prototype disagree, the spec wins.
