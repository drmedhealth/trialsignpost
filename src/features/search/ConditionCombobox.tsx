"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { suggestConditions } from "@/lib/ctgov/client";
import { localSuggestions, mergeSuggestions } from "@/lib/search/conditions";
import { cn } from "@/lib/utils/cn";

const DEBOUNCE_MS = 250;

/**
 * Condition input with autocomplete (WAI-ARIA combobox pattern with a listbox popup).
 * Local suggestions appear instantly; live ClinicalTrials.gov suggestions replace them after a
 * short debounce, and an in-flight request is aborted when the person keeps typing.
 */
export function ConditionCombobox({
  value,
  onChange,
  onPick,
  inputClassName,
  autoFocus = false,
}: {
  value: string;
  onChange: (value: string) => void;
  onPick?: (value: string) => void;
  inputClassName?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const listId = `${id}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [live, setLive] = useState<{ query: string; items: string[] }>({ query: "", items: [] });
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const query = value.trim();
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      suggestConditions(query, { signal: controller.signal })
        .then((items) => setLive({ query, items }))
        .catch(() => undefined); // local suggestions remain
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const query = value.trim();
  const suggestions =
    query.length < 2
      ? []
      : mergeSuggestions(live.query === query ? live.items : [], localSuggestions(query));
  const expanded = open && suggestions.length > 0;

  const pick = (item: string) => {
    onChange(item);
    setOpen(false);
    setActive(-1);
    onPick?.(item);
  };

  return (
    <div className="relative w-full">
      <label htmlFor={id} className="sr-only">
        Condition or disease
      </label>
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
      />
      <input
        ref={inputRef}
        id={id}
        type="search"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? `${id}-opt-${active}` : undefined}
        autoComplete="off"
        spellCheck={false}
        // eslint-disable-next-line jsx-a11y/no-autofocus -- only on the dedicated search page
        autoFocus={autoFocus}
        placeholder="Condition, e.g. breast cancer"
        value={value}
        maxLength={200}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" && suggestions.length > 0) {
            e.preventDefault();
            setOpen(true);
            setActive((i) => (i + 1) % suggestions.length);
          } else if (e.key === "ArrowUp" && suggestions.length > 0) {
            e.preventDefault();
            setActive((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
          } else if (e.key === "Enter" && expanded && active >= 0) {
            const item = suggestions[active];
            if (item) {
              e.preventDefault();
              pick(item);
            }
          } else if (e.key === "Escape") {
            setOpen(false);
            setActive(-1);
          }
        }}
        className={cn("input h-14 rounded-2xl pl-12 text-base font-medium", inputClassName)}
      />
      <ul
        id={listId}
        role="listbox"
        aria-label="Condition suggestions"
        hidden={!expanded}
        className="absolute inset-x-0 top-[calc(100%+6px)] z-30 max-h-72 overflow-auto rounded-2xl border border-line/40 bg-surface p-1.5 shadow-lift"
      >
        {suggestions.map((item, index) => (
          <li
            key={item}
            id={`${id}-opt-${index}`}
            role="option"
            aria-selected={index === active}
            onMouseDown={(e) => {
              e.preventDefault();
              pick(item);
            }}
            onMouseEnter={() => setActive(index)}
            className={cn(
              "cursor-pointer rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink",
              index === active && "bg-sky-soft text-primary",
            )}
          >
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
