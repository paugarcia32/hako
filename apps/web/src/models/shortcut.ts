export type Shortcut = {
  keys: string;
  label: string;
  run(): void;
  allowInInputs?: boolean;
};
