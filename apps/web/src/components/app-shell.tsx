import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useState } from "react";
import { isTypingTarget } from "../lib/is-typing-target.js";
import type { SignedInSession } from "../models/signed-in-session.js";
import { AddItemDialog } from "./add-item-dialog.js";
import { SearchBar } from "./search-bar.js";
import { Sidebar } from "./sidebar.js";
import { buttonClass, secondaryButtonClass } from "./styles.js";

type Props = {
  session: SignedInSession;
  children: ReactNode;
};

export function AppShell({ session, children }: Props) {
  const [signingOut, setSigningOut] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "a" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      setAdding(true);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await session.signOut();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-800 dark:bg-stone-900 dark:text-stone-100">
      <header className="border-stone-200 border-b dark:border-stone-800">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
          <Link to="/" className="font-semibold tracking-tight">
            Hako
          </Link>
          <button
            type="button"
            className={`${buttonClass} ml-2 py-1.5`}
            onClick={() => setAdding(true)}
            title="Add a link (A)"
          >
            Add
          </button>
          <SearchBar />
          <span className="hidden text-sm text-stone-500 sm:inline dark:text-stone-400">
            {session.email}
          </span>
          <Link to="/settings" className={secondaryButtonClass}>
            Settings
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className={secondaryButtonClass}
          >
            Log out
          </button>
        </div>
      </header>
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 md:flex-row">
        <Sidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <AddItemDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
