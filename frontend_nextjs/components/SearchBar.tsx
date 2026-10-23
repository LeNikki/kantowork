"use client";

import { useId, type FormEvent } from "react";
import { Search } from "lucide-react";

type SearchBarProps = {
  className?: string;
  onQuery?: (query: string) => void;
  onSubmit?: (query: string) => void;
  placeholder?: string;
  label?: string;
};

const DEFAULT_LABEL = "Search workers, skills, or services";
const DEFAULT_PLACEHOLDER = "Search workers, skills, or services...";

export default function SearchBar({
  className = "",
  onQuery,
  onSubmit,
  placeholder = DEFAULT_PLACEHOLDER,
  label = DEFAULT_LABEL,
}: SearchBarProps) {
  // The navbar renders a desktop and a mobile search bar; useId keeps their
  // ids unique so the sr-only labels don't both point at the same input.
  const id = useId();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onSubmit) return;

    const value = new FormData(event.currentTarget).get("q");
    onSubmit(typeof value === "string" ? value : "");
  };

  return (
    <form role="search" onSubmit={submit} className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
      />
      <input
        id={id}
        name="q"
        type="search"
        placeholder={placeholder}
        onChange={(e) => onQuery?.(e.target.value)}
        className="h-10 w-full rounded-lg border border-black/10 bg-surface pl-9 pr-3 text-sm text-foreground placeholder:text-zinc-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25 dark:border-white/10"
      />
    </form>
  );
}
