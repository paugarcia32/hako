export type TextRange = {
  from?: number;
  to?: number;
  // Characters to skip from the start of `from`, to go on with a reading that was cut.
  offset?: number;
};
