import { useNavigate, useSearch } from "@tanstack/react-router";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { isTypingTarget } from "../lib/is-typing-target.js";
import { SearchHelp } from "./search-help.js";
import { inputClass } from "./styles.js";

export function SearchBar() {
  const navigate = useNavigate();
  const { q } = useSearch({ strict: false });
  const [value, setValue] = useState(q ?? "");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setValue(q ?? "");
  }, [q]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      input.current?.focus();
      input.current?.select();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/search", search: { q: value.trim() } });
  }

  return (
    <search className="order-last min-w-0 basis-full sm:order-none sm:flex-1 sm:basis-auto">
      <form onSubmit={handleSubmit} className="flex items-center gap-1">
        <input
          ref={input}
          type="search"
          aria-label="Search"
          placeholder="Search…  ( / )"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className={`${inputClass} py-1.5 sm:max-w-md`}
        />
        <SearchHelp />
      </form>
    </search>
  );
}
