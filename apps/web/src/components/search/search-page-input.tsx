import { Icon, Kbd } from "@hako/ui";
import type { KeyboardEvent, RefObject } from "react";

type Props = {
  value: string;
  onChange(value: string): void;
  onClear(): void;
  inputRef: RefObject<HTMLInputElement | null>;
};

export function SearchPageInput({ value, onChange, onClear, inputRef }: Props) {
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Escape") return;
    if (value !== "") {
      event.preventDefault();
      onClear();
    } else {
      event.currentTarget.blur();
    }
  }

  return (
    <div className="relative flex h-11 items-center gap-3 rounded-md border border-control bg-surface px-3.5 transition-colors duration-fast ease-out focus-within:border-accent">
      <Icon name="search" size="button" className="text-tertiary" />
      <input
        ref={inputRef}
        type="search"
        aria-label="Search your library"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search your library"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        className="h-full min-w-0 [&::-webkit-search-cancel-button]:appearance-none flex-1 bg-transparent text-base text-primary outline-none placeholder:text-tertiary"
      />
      <Kbd>esc</Kbd>
    </div>
  );
}
