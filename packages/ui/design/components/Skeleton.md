# Skeleton

Placeholder while a view loads. `variant`: `row` (with `count`), `card` (`media={false}` for text-only), `text` (`lines`), `block` (`width`, `height`). Blocks are `bg-hover` with a slow pulse (stopped under reduced motion). Match the real layout so nothing jumps when content arrives. Don't use skeletons for a single pending item: that is the row's pending state.
