import type { TagSummary } from "@hako/schemas";
import { useEffect, useRef, useState } from "react";
import type { TagRename } from "../models/tag-rename.js";
import { errorMessage } from "./error-message.js";
import { existingTagOf } from "./existing-tag.js";

type Options = {
  tag: TagSummary;
  editing: boolean;
  onEditingChange(editing: boolean): void;
  onRename(name: string): Promise<unknown>;
};

export function useTagRename({ tag, editing, onEditingChange, onRename }: Options): TagRename {
  const [name, setName] = useState(tag.name);
  const [error, setError] = useState<string>();
  const [existing, setExisting] = useState<{ id: string; name: string }>();
  const [busy, setBusy] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  // Opened from a menu, the field must wait for the menu to finish handing focus back.
  useEffect(() => {
    if (!editing) return;
    const timer = setTimeout(() => {
      field.current?.focus();
      field.current?.select();
    });
    return () => clearTimeout(timer);
  }, [editing]);

  function stop() {
    setName(tag.name);
    setError(undefined);
    setExisting(undefined);
    onEditingChange(false);
  }

  function change(next: string) {
    setName(next);
    setError(undefined);
    setExisting(undefined);
  }

  async function save() {
    const trimmed = name.trim();
    if (!trimmed || trimmed === tag.name) {
      stop();
      return;
    }
    setBusy(true);
    try {
      await onRename(trimmed);
      stop();
    } catch (err) {
      const taken = existingTagOf(err);
      setExisting(taken);
      setError(taken ? `A tag named ${taken.name} already exists` : errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return { name, change, error, existing, busy, field, save, stop };
}
