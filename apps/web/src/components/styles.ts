import { buttonClassName } from "@hako/ui";

// TODO(ui): the item list, detail and add dialog move to @hako/ui components when their
// screens are rebuilt; until then these keep them on the design tokens.
export const inputClass =
  "h-control-md w-full rounded-sm border border-control bg-surface px-3 text-primary text-sm outline-none placeholder:text-tertiary focus:border-focus-ring focus:ring-1 focus:ring-focus-ring";

export const selectClass =
  "h-control-md rounded-sm border border-control bg-surface px-3 text-primary text-sm outline-none focus:border-focus-ring focus:ring-1 focus:ring-focus-ring";

export const buttonClass = buttonClassName("primary");

export const secondaryButtonClass = buttonClassName("secondary");

export const smallButtonClass = buttonClassName("ghost", "sm");

export const errorTextClass = "text-danger text-sm";
