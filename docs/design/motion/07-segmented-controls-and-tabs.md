# 07 · Segmented controls and tabs

Prototype: `07-segmented-controls-and-tabs.html`. Where: `SegmentedControl` and `Tabs` in `@hako/ui`, so every screen gets it (List / Board, item status, Tags filter, Feeds filter, Settings tabs).

## SegmentedControl

- The `bg-raised` thumb is one element behind the options. It slides to the chosen option and stretches to its width: `transform` + `width`, `duration-base`.
- Option labels cross-fade to `text-primary` (`duration-fast`).

## Tabs

- The 2 px `text-primary` underline is one element under the tab list. It slides and stretches to the selected tab the same way.

## Behaviour

- On first paint the thumb is already in place: no animation until after the first measurement.
- Re-measure when fonts load and when the control resizes.
- Keyboard: unchanged from Radix (arrows, Home, End); the thumb follows the selection.
- Reduced motion: instant.

## Build notes

- One change in two components. No screen needs to know about it.
