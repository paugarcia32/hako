# 05 · Fetching shimmer

Prototype: `05-fetching-shimmer.html`. Where: pending items in lists, cards and the sidebar activity line. Refines the pending state of `FetchIndicator` (`05-fetch-states` screen).

## Pending

- The mono URL and "Fetching…" stay `text-tertiary`. A soft band of `text-primary` sweeps across the text, left to right: a gradient clipped to the text, 1.8 s per sweep, linear, resting for the last 30% of each cycle.
- Each row's sweep starts 240 ms after the previous row's, so they don't pulse in sync.
- The text is the activity indicator, so **the row spinner goes**. The sidebar's "Fetching 3 items…" keeps its small `warning` spinner (it is the global status) and shimmers too.

## Resolve

- The shimmer stops; title, domain and tags fade in (`duration-base`). Nothing moves.

## Fail

- The shimmer stops on the spot. A `danger` alert icon with the reason in its tooltip, plus **Retry**. Failure never animates.

## Build notes

- Contrast holds: the text never goes below `text-tertiary`.
- Reduced motion: no sweep, plain `text-tertiary` text.
- If the shimmer turns out too busy with many pending rows, the fallback is today's spinner; the prototype has both behind a switch.
