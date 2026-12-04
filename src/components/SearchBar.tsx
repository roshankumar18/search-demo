import { useId, useState } from "react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  loading?: boolean;
  placeholder?: string;
  /** Optional autocomplete list; picking one calls onPick. */
  suggestions?: string[];
  onPick?: (phrase: string) => void;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  loading = false,
  placeholder = "Search products…",
  suggestions = [],
  onPick,
}: SearchBarProps) {
  const listId = useId();
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const showList = focused && suggestions.length > 0;
  const pick = (phrase: string) => {
    setActive(-1);
    setFocused(false);
    onPick?.(phrase);
  };
  return (
    <div className="w-full space-y-3">
      <form
        className="relative flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          setFocused(false);
          onSubmit();
        }}
      >
        <div className="relative flex-1">
          <svg
            className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-stone-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <title>Search</title>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-4.35-4.35M11 18a7 7 0 100-14 7 7 0 000 14z"
            />
          </svg>
          <input
            type="search"
            aria-label="Search products"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
            autoComplete="off"
            value={value}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onKeyDown={(event) => {
              if (!showList) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((a) => Math.min(a + 1, suggestions.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((a) => Math.max(a - 1, -1));
              } else if (event.key === "Enter" && active >= 0) {
                event.preventDefault();
                pick(suggestions[active]);
              } else if (event.key === "Escape") {
                setFocused(false);
              }
            }}
            onChange={(event) => {
              setActive(-1);
              setFocused(true);
              onChange(event.target.value);
            }}
            placeholder={placeholder}
            className="w-full rounded-2xl border border-stone-200 bg-white py-3.5 pr-4 pl-12 text-base text-stone-900 shadow-sm outline-none transition placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
          />
          {loading ? (
            <span className="absolute top-1/2 right-4 h-5 w-5 -translate-y-1/2 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          ) : null}
          {showList ? (
            <ul
              id={listId}
              role="listbox"
              className="absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border border-stone-200 bg-white py-2 shadow-lg"
            >
              {suggestions.map((phrase, i) => (
                <li
                  key={phrase}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    pick(phrase);
                  }}
                  className={`cursor-pointer px-5 py-2.5 text-sm text-stone-800 ${i === active ? "bg-amber-50" : ""}`}
                >
                  {phrase}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <button
          type="submit"
          className="rounded-2xl bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-50"
          disabled={loading || !value.trim()}
        >
          Search
        </button>
      </form>
    </div>
  );
}
