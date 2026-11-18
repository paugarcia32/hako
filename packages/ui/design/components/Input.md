# Input

Single-line text field. Props: `icon` (leading, 14px), `kbd` (trailing hint), `mono` (URLs, API keys), `size` (`md` | `sm`), `label`, `hint`, `error`; everything else goes to the `<input>`.

- Search = `icon="search"` + `kbd="/"`. URL fields are always `mono`.
- Placeholder text says what goes in ("Paste a URL"), never instructions.
- Errors replace the hint, in `danger`, and say how to fix it.
- Boundary is `border-control` (3:1); focus turns it `focus-ring`.
