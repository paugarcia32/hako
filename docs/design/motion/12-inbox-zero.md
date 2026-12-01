# 12 · Inbox zero

Prototype: `12-inbox-zero.html`. Where: the Inbox empty state (`EmptyState`). The app's one celebration, and a quiet one.

## Archiving the last item

1. The row folds as usual (`duration-base`).
2. The sidebar Inbox count rolls to 0 and then fades out; the Archive count rolls up.
3. The header "1 item" and the group label ("Today") fade away.
4. The empty state rises 4 px and fades in (`duration-base`).
5. A thin `success` ring draws itself (`duration-slow`), then the check draws inside it (`duration-base`).
6. It says **Inbox zero** and stops (README: "An empty Inbox says 'Inbox zero' and stops there"). No confetti, no extra copy.
7. Toast: "Archived the last item" + **Undo** (`z`), which brings the row back and restores the counts.

## Arriving at an empty Inbox

- Same state, already drawn, no animation. The celebration only plays when the user empties it.

## Build notes

- New token used: `duration-slow`. Reduced motion: the state appears fully drawn.
