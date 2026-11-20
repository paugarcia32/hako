export type JobErrorText = {
  // One line for rows: "403 Forbidden · the site blocked the fetch".
  line: string;
  // A sentence or two for the item's error card.
  explanation: string;
  // The "Response" fact on the error card, when the error has one: "403 Forbidden".
  response?: string;
};
