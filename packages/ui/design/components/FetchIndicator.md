# FetchIndicator

Background fetch state: `state` `pending` | `retrying` | `failed` | `ok`. Props: `reason` (shown after "Fetch failed", or in a tooltip when `compact`), `onRetry`, `attempt`, `showOk`, `compact` (icon only, for rows and cards).

- `ok` renders nothing unless `showOk`: success is the normal case.
- `pending` / `retrying`: amber (`warning`) spinner, quiet label.
- `failed`: `danger` icon and words, plain reason, a Retry ghost button in the detail panel.
- Reasons are short and human: "403 Forbidden", "Timed out after 30s", "Not a PDF".
