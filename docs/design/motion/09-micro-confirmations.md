# 09 · Micro-confirmations

Prototype: `09-micro-confirmations.html`. Small answers to "did that work?", right where the user clicked.

## Shared vocabulary

- **Swap**: the old label/icon fades out (`duration-fast`) while scaling to 0.8; the new one fades in from 0.8 (`duration-base` for the scale). Both share one grid cell.
- **Drawn check**: a `success` check whose stroke draws itself (`duration-base`, starting 60 ms into the swap).
- **Reserved width**: the control keeps the width of its longest label, so nothing nearby moves.

## Cases

- **Copy** (API key, any copy button): "Copy" → check + "Copied"; back to "Copy" after 1.5 s.
- **Suggested tag, accept** (item detail): the dashed outline cross-fades to the solid one (two outline layers, opacity), and the sparkle and accept/reject buttons fold away (width → 0 + fade). It's now an ordinary `TagChip`.
- **Suggested tag, reject**: the chip narrows to 0 and fades; the following chips close the gap.
- **Save a feed entry**: "Save" → check + "Saved to Inbox"; the entry turns read; the sidebar Inbox count rolls up (see *Rolling number*). No toast: the count shows where it went.
- **Mark read**: the title eases from `text-primary` to `text-secondary` (`duration-base`); weight 500 → 400 is instant (Inter loads as fixed weights). The button answers with the check.

## Build notes

- Build the swap and the drawn check once in `@hako/ui` and use them in `Button`/`IconButton` states and `TagChip` (`suggested` variant).
- Reduced motion: instant swaps, check shown fully drawn.
