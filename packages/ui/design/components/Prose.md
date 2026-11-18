# Prose

The reader: extracted content as calm long-form text. Pass children or `html` (**sanitized** HTML only). `reader-body` 16px / 1.65, max `reader-measure` (68ch), headings `reader-h1` / `reader-h2`, links in `accent`, normal tracking.

- Videos: one `<p class="hk-cue">` per cue with a `<button class="hk-ts">12:34</button>` that seeks the player.
- PDFs: a `<div class="hk-page-marker">p. 7</div>` before each page's text.
- Search results link to the same anchors (paragraph, `12:34`, `p. 7`).
