# Design screens

Screens from the Hako design in Claude Design. Each screen has:

- `<nn>-<screen>-light.webp` and `<nn>-<screen>-dark.webp`: the picture, 1440 px wide. Look at it first.
- `<nn>-<screen>.html`: the screen's mockup markup from Claude Design. Read it for exact spacing, sizes, copy, states and example data. Its CSS variables (`--bg-surface`, `--text-tertiary`, `--row-height`…) are the design tokens; the `hk-*` classes are mockup stand-ins for `@hako/ui` components; `{{…}}` and `<sc-for>` are template placeholders, and the `<script type="text/x-dc">` at the end holds the example data. It's a reference, not code to copy: build with `@hako/ui` and the token classes.

| #   | Screen                                                      | Files                                  |
| --- | ----------------------------------------------------------- | -------------------------------------- |
| 01  | Inbox, list view                                            | `01-inbox-list*`                       |
| 02  | Inbox, board view                                           | `02-inbox-board*`                      |
| 03  | Item detail: article; video with transcript                 | `03-item-detail-article*`, `03-item-detail-video-transcript*` |
| 04  | Search results                                              | `04-search-results*`                   |
| 05  | Fetch states sheet (every state of a fetching item)         | `05-fetch-states*`                     |
| 06  | Feeds list; Add feed dialog (feeds found / no feed found)   | `06-feeds*`, `06-feeds-add-dialog*`    |
| 07  | Settings → API keys                                         | `07-settings-api-keys*`                |
| 08  | Import: choose and map; progress and results                | `08-import-*`                          |
| 09  | Background activity panel; fetch error card in item detail  | `09-background-activity*`, `09-fetch-error-card*` |
| 10  | Projects list (light shows the row menu open)               | `10-projects*`                         |
| 11  | Tags list (light shows a selection and a refused rename); merge dialog | `11-tags*`, `11-tags-merge-dialog*` |
| 12  | Settings → Agent activity                                   | `12-settings-agent-activity*`          |

Plans point to these when they build a screen. Match layout, spacing and type; the tokens and components come from `@hako/ui`. When the picture and the HTML disagree, the HTML wins.

To refresh them, export the board from Claude Design as standalone HTML and as PNGs, and regenerate both kinds of file with the same names.

Screens without an export are described here:

- Settings, Account section (first section of `/settings`, anchor `#account`, reachable from the sidebar account menu and the palette): email row with a Change dialog (new email and current password), password row with a Change password dialog (current, new, repeat, "Sign out other devices" checked by default), and the list of active sessions. Each session shows "Browser on OS", its IP, sign-in date and last activity; the current one carries a "This device" badge and the others a danger Revoke button with a confirm dialog. "Sign out all other devices" appears only when other sessions exist.
