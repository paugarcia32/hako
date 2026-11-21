# Design screens

Screens exported from the Hako design in Claude Design, light and dark, named by screen and numbered in the order of the screens brief:

- `01-inbox-list-light.png`, `01-inbox-list-dark.png`
- `02-inbox-board-*.png`
- `03-item-detail-article-*.png`, `03-item-detail-video-*.png`
- `04-search-*.png`
- `05-fetch-states-*.png`
- `06-feeds-*.png`
- `07-settings-api-keys-*.png`
- `08-import-*.png`
- `09-background-activity-dark.webp` (sidebar indicator and activity panel), `09-fetch-error-card-dark.webp` (fetch error card in the item detail): reference images, dark only

Plans point to these when they build a screen. Match layout, spacing and type; the tokens and components come from `@hako/ui`.

Screens without an exported image are described here:

- Settings, Account section (first section of `/settings`, anchor `#account`, reachable from the sidebar account menu and the palette): email row with a Change dialog (new email and current password), password row with a Change password dialog (current, new, repeat, "Sign out other devices" checked by default), and the list of active sessions. Each session shows "Browser on OS", its IP, sign-in date and last activity; the current one carries a "This device" badge and the others a danger Revoke button with a confirm dialog. "Sign out all other devices" appears only when other sessions exist.
