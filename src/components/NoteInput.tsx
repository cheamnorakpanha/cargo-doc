"use client";

import React, { useEffect, useState } from "react";
import { cn } from "@/utils/cn";

interface NoteInputProps {
  value: string;
  onSave: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/** Text input that saves on blur or Enter, and resets on Escape. */
export function NoteInput({
  value,
  onSave,
  placeholder = "Add note…",
  className,
}: NoteInputProps) {
  const [draft, setDraft] = useState(value);

  // Sync when the value changes externally (undo, another view editing it).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(value);
  }, [value]);

  return (
    <input
      type="text"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== value) onSave(draft);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          setDraft(value);
          // Blur after the reset so the stale draft isn't saved.
          requestAnimationFrame(() => e.currentTarget?.blur());
        }
      }}
      onClick={(e) => e.stopPropagation()}
      placeholder={placeholder}
      className={cn(
        "w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs outline-none transition-colors",
        "placeholder:text-muted-foreground/60 hover:border-border focus:border-primary focus:bg-card",
        className,
      )}
    />
  );
}
