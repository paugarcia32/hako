import { SearchInput } from "@hako/ui";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { useShortcut } from "../../lib/app-context.js";
import { SearchHelp } from "./search-help.js";

type Props = { placeholder?: string; withHelp?: boolean };

export function SearchBar({ placeholder, withHelp = true }: Props) {
  const navigate = useNavigate();
  const { q } = useSearch({ strict: false });
  const [value, setValue] = useState(q ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(q ?? "");
  }, [q]);

  useShortcut("/", "Search", () => {
    input.current?.focus();
    input.current?.select();
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/search", search: { q: value.trim() } });
  }

  return (
    <search className="min-w-0 flex-1 basis-60 sm:max-w-90">
      <form onSubmit={handleSubmit} className="flex items-center gap-1">
        <SearchInput
          ref={input}
          aria-label="Search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="flex-1"
          {...(placeholder && { placeholder })}
        />
        {withHelp && <SearchHelp />}
      </form>
    </search>
  );
}
