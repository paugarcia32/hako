# 10 · Merge tags

Prototype: `10-merge-tags.html`. Where: the tags page (`11-tags*` screens) and its merge dialog (`11-tags-merge-dialog*`).

## Dialog

- Open: scrim fades in (`duration-base`); the dialog settles from 0.98 scale and 4 px lower. Close (Cancel, Esc, click outside) in `duration-fast`.
- Entry points: selection bar "Merge into…" (`m`), the row's "Merge…", and "Merge" on a pair in the duplicates banner (merges directly, no dialog).

## On confirm, in order

1. The dialog closes.
2. Source rows fold to 0 height and fade (`duration-base`); rows below close up.
3. The target's item count rolls up, starting 120 ms in, once the eye has left the folding rows.
4. The target row glows `bg-hover` and fades back over **900 ms**, which shows where everything went.
5. The header total rolls down (148 → 146 tags).
6. Resolved pairs in the duplicates banner narrow away; the count in its title updates; when none are left the banner folds.
7. Toast: "Merged 2 tags into "docker" · 7 items updated" + **Undo** (`z`).

## Undo

- Rows unfold, counts roll back, banner pairs return.

## Build notes

- The 900 ms glow is the one timing outside the tokens, on purpose (a fading highlight needs time to be seen). It can become `duration-slow` in + `duration-slow` out if we want strict tokens.
- Open question (not motion): does merging rewrite smart views that use the source tag, like rename does?
- Reduced motion: no fold, no roll, no glow.
